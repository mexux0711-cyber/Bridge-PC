// Superior Bridge · IMe and hirxs · GPL-3.0
// Shared UI Designer vocabulary. Use the active language from the editor so
// system language detection and a manual override follow the same path.
(() => {
'use strict'
const columns=['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl']
const terms=new Map()
function add(text){
 for(const line of text.trim().split('\n')){
  if(!line)continue
  const cells=line.split('|')
  terms.set(cells[0],cells)
 }
}
add(`
Create new interface|Crear interfaz|Criar interface|Créer une interface|Neue Oberfläche|Создать интерфейс|新建界面|新增介面|新しい画面を作成|새 UI 만들기|Interface maken
Edit existing interface|Editar interfaz existente|Editar interface existente|Modifier une interface|Oberfläche bearbeiten|Изменить интерфейс|编辑已有界面|編輯現有介面|既存の画面を編集|기존 UI 편집|Interface bewerken
Import interface|Importar interfaz|Importar interface|Importer une interface|Oberfläche importieren|Импорт интерфейса|导入界面|匯入介面|画面をインポート|UI 가져오기|Interface importeren
Start from template|Usar una plantilla|Usar um modelo|Utiliser un modèle|Vorlage verwenden|Начать с шаблона|使用模板|使用範本|テンプレートを使う|템플릿 사용|Sjabloon gebruiken
Community templates|Plantillas de la comunidad|Modelos da comunidade|Modèles communautaires|Community-Vorlagen|Шаблоны сообщества|社区模板|社群範本|コミュニティのテンプレート|커뮤니티 템플릿|Communitysjablonen
Recent interfaces|Interfaces recientes|Interfaces recentes|Interfaces récentes|Zuletzt verwendet|Недавние интерфейсы|最近的界面|最近的介面|最近の画面|최근 UI|Recente interfaces
Private templates|Plantillas privadas|Modelos privados|Modèles privés|Private Vorlagen|Личные шаблоны|私有模板|私人範本|個人テンプレート|개인 템플릿|Privésjablonen
All templates|Todas las plantillas|Todos os modelos|Tous les modèles|Alle Vorlagen|Все шаблоны|所有模板|所有範本|すべてのテンプレート|모든 템플릿|Alle sjablonen
Interfaces|Interfaces|Interfaces|Interfaces|Oberflächen|Интерфейсы|界面|介面|画面|인터페이스|Interfaces
Design|Diseño|Design|Conception|Entwurf|Дизайн|设计|設計|デザイン|디자인|Ontwerp
Code|Código|Código|Code|Code|Код|代码|程式碼|コード|코드|Code
Split|Dividir|Dividir|Partager|Teilen|Разделить|拆分|分割|分割|분할|Splitsen
Split view|Vista dividida|Tela dividida|Vue partagée|Geteilte Ansicht|Разделённый вид|分屏|分割檢視|分割表示|분할 보기|Gesplitste weergave
Preview|Vista previa|Prévia|Aperçu|Vorschau|Просмотр|预览|預覽|プレビュー|미리 보기|Voorbeeld
Simple|Sencillo|Simples|Simple|Einfach|Простой|简单|簡單|簡易|간단히|Eenvoudig
Advanced|Avanzado|Avançado|Avancé|Erweitert|Расширенный|高级|進階|詳細|고급|Geavanceerd
Basic|Básico|Básico|Base|Grundlagen|Основы|基础|基本|基本|기본|Basis
Save|Guardar|Salvar|Enregistrer|Speichern|Сохранить|保存|儲存|保存|저장|Opslaan
Close|Cerrar|Fechar|Fermer|Schließen|Закрыть|关闭|關閉|閉じる|닫기|Sluiten
Open|Abrir|Abrir|Ouvrir|Öffnen|Открыть|打开|開啟|開く|열기|Openen
Cancel|Cancelar|Cancelar|Annuler|Abbrechen|Отмена|取消|取消|キャンセル|취소|Annuleren
Create|Crear|Criar|Créer|Erstellen|Создать|创建|建立|作成|만들기|Maken
Apply|Aplicar|Aplicar|Appliquer|Übernehmen|Применить|应用|套用|適用|적용|Toepassen
Delete|Eliminar|Excluir|Supprimer|Löschen|Удалить|删除|刪除|削除|삭제|Verwijderen
Remove|Quitar|Remover|Retirer|Entfernen|Убрать|移除|移除|取り除く|제거|Verwijderen
Import|Importar|Importar|Importer|Importieren|Импорт|导入|匯入|インポート|가져오기|Importeren
Export|Exportar|Exportar|Exporter|Exportieren|Экспорт|导出|匯出|エクスポート|내보내기|Exporteren
Undo|Deshacer|Desfazer|Annuler|Rückgängig|Отменить|撤销|復原|元に戻す|실행 취소|Ongedaan maken
Redo|Rehacer|Refazer|Rétablir|Wiederholen|Повторить|重做|重做|やり直す|다시 실행|Opnieuw
Copy|Copiar|Copiar|Copier|Kopieren|Копировать|复制|複製|コピー|복사|Kopiëren
Paste|Pegar|Colar|Coller|Einfügen|Вставить|粘贴|貼上|貼り付け|붙여넣기|Plakken
Duplicate|Duplicar|Duplicar|Dupliquer|Duplizieren|Дублировать|创建副本|建立副本|複製|복제|Dupliceren
Group|Agrupar|Agrupar|Grouper|Gruppieren|Группировать|组合|群組|グループ化|그룹화|Groeperen
Search|Buscar|Pesquisar|Rechercher|Suchen|Поиск|搜索|搜尋|検索|검색|Zoeken
Library|Biblioteca|Biblioteca|Bibliothèque|Bibliothek|Библиотека|组件库|元件庫|ライブラリ|라이브러리|Bibliotheek
Components|Componentes|Componentes|Composants|Komponenten|Компоненты|组件|元件|コンポーネント|구성 요소|Componenten
Hierarchy|Jerarquía|Hierarquia|Hiérarchie|Hierarchie|Иерархия|层次结构|階層|階層|계층|Hiërarchie
Layers|Capas|Camadas|Calques|Ebenen|Слои|图层|圖層|レイヤー|레이어|Lagen
Textures|Texturas|Texturas|Textures|Texturen|Текстуры|纹理|材質|テクスチャ|텍스처|Texturen
Inspector|Inspector|Inspetor|Inspecteur|Inspektor|Инспектор|检查器|檢查器|インスペクター|검사기|Inspectie
Properties|Propiedades|Propriedades|Propriétés|Eigenschaften|Свойства|属性|屬性|プロパティ|속성|Eigenschappen
Timeline|Línea de tiempo|Linha do tempo|Chronologie|Zeitleiste|Шкала времени|时间轴|時間軸|タイムライン|타임라인|Tijdlijn
Events|Eventos|Eventos|Événements|Ereignisse|События|事件|事件|イベント|이벤트|Gebeurtenissen
Bindings|Conexiones|Vínculos|Liaisons|Bindungen|Привязки|绑定|繫結|バインド|바인딩|Koppelingen
Nodes|Nodos|Nós|Nœuds|Knoten|Узлы|节点|節點|ノード|노드|Knooppunten
Diagnostics|Diagnósticos|Diagnósticos|Diagnostics|Diagnose|Диагностика|诊断|診斷|診断|진단|Diagnose
Phone portrait|Teléfono vertical|Celular na vertical|Téléphone vertical|Handy hochkant|Телефон вертикально|手机竖屏|手機直向|スマホ縦|휴대폰 세로|Telefoon staand
Phone landscape|Teléfono horizontal|Celular na horizontal|Téléphone horizontal|Handy quer|Телефон горизонтально|手机横屏|手機橫向|スマホ横|휴대폰 가로|Telefoon liggend
Tablet|Tableta|Tablet|Tablette|Tablet|Планшет|平板|平板|タブレット|태블릿|Tablet
Ultrawide|Ultrapanorámico|Ultralargo|Ultralarge|Ultrabreit|Сверхширокий|超宽屏|超寬螢幕|超ワイド|울트라와이드|Ultrabreed
Console|Consola|Console|Console|Konsole|Консоль|控制台|主機|コンソール|콘솔|Console
Custom|Personalizado|Personalizado|Sur mesure|Angepasst|Свой|自定义|自訂|カスタム|사용자 지정|Aangepast
Custom HUD|HUD personalizado|HUD personalizado|HUD personnalisé|Eigenes HUD|Свой HUD|自定义 HUD|自訂 HUD|カスタム HUD|사용자 지정 HUD|Eigen HUD
Settings menu|Menú de ajustes|Menu de ajustes|Paramètres|Einstellungen|Настройки|设置菜单|設定選單|設定メニュー|설정 메뉴|Instellingen
Interactive shop|Tienda interactiva|Loja interativa|Boutique interactive|Interaktiver Laden|Магазин|互动商店|互動商店|ショップ|상점|Winkel
Simple menu|Menú sencillo|Menu simples|Menu simple|Einfaches Menü|Простое меню|简单菜单|簡單選單|メニュー|간단한 메뉴|Eenvoudig menu
Dialogue|Diálogo|Diálogo|Dialogue|Dialog|Диалог|对话|對話|会話|대화|Dialoog
Health bar|Barra de salud|Barra de vida|Barre de vie|Lebensleiste|Здоровье|生命条|生命條|体力バー|체력 바|Levensbalk
Energy bar|Barra de energía|Barra de energia|Barre d’énergie|Energieleiste|Энергия|能量条|能量條|エネルギーバー|에너지 바|Energiebalk
Quest tracker|Seguimiento de misión|Missão|Suivi de quête|Questanzeige|Задание|任务追踪|任務追蹤|クエスト|퀘스트|Opdracht
Confirmation dialog|Confirmación|Confirmação|Confirmation|Bestätigung|Подтверждение|确认对话框|確認對話方塊|確認|확인 창|Bevestiging
Score display|Marcador|Placar|Score|Punktestand|Счёт|计分板|計分板|スコア|점수판|Score
Information panel|Panel informativo|Painel de informações|Informations|Infobereich|Информация|信息面板|資訊面板|情報パネル|정보 패널|Informatie
Category menu|Menú de categorías|Menu de categorias|Catégories|Kategorien|Категории|分类菜单|分類選單|カテゴリ|카테고리|Categorieën
Player selection|Selección de jugador|Seleção de jogador|Choix du joueur|Spielerauswahl|Выбор игрока|选择玩家|選擇玩家|プレイヤー選択|플레이어 선택|Speler kiezen
Simple calculator|Calculadora sencilla|Calculadora simples|Calculatrice|Rechner|Калькулятор|计算器|計算機|電卓|계산기|Rekenmachine
Notification|Notificación|Notificação|Notification|Mitteilung|Уведомление|通知|通知|通知|알림|Melding
Interactive form|Formulario interactivo|Formulário interativo|Formulaire interactif|Interaktives Formular|Интерактивная форма|交互式表单|互動表單|対話型フォーム|대화형 양식|Interactief formulier
Classic form|Formulario clásico|Formulário clássico|Formulaire classique|Klassisches Formular|Обычная форма|经典表单|傳統表單|従来のフォーム|기본 양식|Klassiek formulier
Custom interface|Interfaz personalizada|Interface personalizada|Interface personnalisée|Eigene Oberfläche|Свой интерфейс|自定义界面|自訂介面|カスタム画面|사용자 지정 UI|Eigen interface
`)

add(`
Add event|Añadir evento|Adicionar evento|Ajouter un événement|Ereignis hinzufügen|Добавить событие|添加事件|新增事件|イベントを追加|이벤트 추가|Gebeurtenis toevoegen
On click|Al pulsar|Ao clicar|Au clic|Bei Klick|При нажатии|点击时|點選時|クリック時|클릭할 때|Bij klikken
On value changed|Al cambiar el valor|Ao alterar o valor|Au changement de valeur|Bei Wertänderung|При изменении значения|值更改时|值變更時|値が変わった時|값 변경 시|Bij waardewijziging
On submit|Al enviar|Ao enviar|À l’envoi|Beim Absenden|При отправке|提交时|送出時|送信時|제출 시|Bij verzenden
Score|Puntuación|Pontuação|Score|Punktestand|Счёт|分数|分數|スコア|점수|Score
Function|Función|Função|Fonction|Funktion|Функция|函数|函式|関数|함수|Functie
Set value|Asignar valor|Definir valor|Définir une valeur|Wert setzen|Задать значение|设置值|設定值|値を設定|값 설정|Waarde instellen
Show|Mostrar|Mostrar|Afficher|Anzeigen|Показать|显示|顯示|表示|표시|Tonen
Hide|Ocultar|Ocultar|Masquer|Ausblenden|Скрыть|隐藏|隱藏|非表示|숨기기|Verbergen
Enable|Activar|Ativar|Activer|Aktivieren|Включить|启用|啟用|有効化|활성화|Inschakelen
Disable|Desactivar|Desativar|Désactiver|Deaktivieren|Выключить|禁用|停用|無効化|비활성화|Uitschakelen
Text|Texto|Texto|Texte|Text|Текст|文本|文字|テキスト|텍스트|Tekst
Open interface|Abrir interfaz|Abrir interface|Ouvrir l’interface|Oberfläche öffnen|Открыть интерфейс|打开界面|開啟介面|UIを開く|인터페이스 열기|Interface openen
Buy|Comprar|Comprar|Acheter|Kaufen|Купить|购买|購買|購入|구매|Kopen
Edit action|Editar acción|Editar ação|Modifier l’action|Aktion bearbeiten|Изменить действие|编辑操作|編輯動作|操作を編集|동작 편집|Actie bewerken
Select a button or input first.|Primero selecciona un botón o un campo.|Selecione um botão ou campo primeiro.|Sélectionnez un bouton ou un champ.|Zuerst eine Schaltfläche oder Eingabe wählen.|Сначала выберите кнопку или поле.|请先选择按钮或输入框。|請先選擇按鈕或輸入欄位。|ボタンか入力欄を選んでください。|버튼 또는 입력을 먼저 선택하세요.|Selecteer eerst een knop of veld.
Inspect|Inspeccionar|Inspecionar|Inspecter|Untersuchen|Проверить|检查|檢查|検査|검사|Inspecteren
Submit|Enviar|Enviar|Envoyer|Absenden|Отправить|提交|送出|送信|제출|Verzenden
Welcome|Bienvenida|Boas-vindas|Bienvenue|Willkommen|Добро пожаловать|欢迎|歡迎|ようこそ|환영합니다|Welkom
What do you want to build?|¿Qué quieres crear?|O que deseja criar?|Que voulez-vous créer ?|Was möchtest du erstellen?|Что хотите создать?|想创建什么？|想建立什麼？|何を作りますか？|무엇을 만들까요?|Wat wil je maken?
Tutorials|Tutoriales|Tutoriais|Tutoriels|Anleitungen|Уроки|教程|教學|チュートリアル|튜토리얼|Handleidingen
Resume draft|Continuar borrador|Retomar rascunho|Reprendre le brouillon|Entwurf fortsetzen|Продолжить черновик|继续草稿|繼續草稿|下書きを再開|초안 계속|Concept hervatten
Discard draft|Descartar borrador|Descartar rascunho|Supprimer le brouillon|Entwurf verwerfen|Удалить черновик|放弃草稿|捨棄草稿|下書きを破棄|초안 삭제|Concept weggooien
Restore last save|Restaurar último guardado|Restaurar último salvamento|Restaurer la sauvegarde|Speicherstand wiederherstellen|Восстановить сохранение|恢复上次保存|還原上次儲存|前の保存に戻す|마지막 저장 복원|Laatste versie herstellen
Restored|Restaurado|Restaurado|Restauré|Wiederhergestellt|Восстановлено|已恢复|已還原|復元完了|복원됨|Hersteld
No matching files|No se encontraron archivos|Nenhum arquivo encontrado|Aucun fichier trouvé|Keine passenden Dateien|Нет подходящих файлов|没有匹配文件|沒有符合的檔案|一致するファイルなし|일치하는 파일 없음|Geen bestanden gevonden
Check the file|Revisa el archivo|Verifique o arquivo|Vérifiez le fichier|Datei prüfen|Проверьте файл|请检查文件|請檢查檔案|ファイルを確認|파일 확인|Controleer het bestand
Reading project…|Leyendo proyecto…|Lendo projeto…|Lecture du projet…|Projekt wird geladen…|Чтение проекта…|读取项目中…|讀取專案中…|読み込み中…|프로젝트 읽는 중…|Project laden…
Create component|Crear componente|Criar componente|Créer un composant|Komponente erstellen|Создать компонент|创建组件|建立元件|部品を作成|구성 요소 만들기|Onderdeel maken
Name|Nombre|Nome|Nom|Name|Имя|名称|名稱|名前|이름|Naam
Save component|Guardar componente|Salvar componente|Enregistrer le composant|Komponente speichern|Сохранить компонент|保存组件|儲存元件|部品を保存|구성 요소 저장|Onderdeel opslaan
Update instances|Actualizar instancias|Atualizar instâncias|Actualiser les instances|Instanzen aktualisieren|Обновить экземпляры|更新实例|更新執行個體|インスタンスを更新|인스턴스 업데이트|Instanties bijwerken
No changes|Sin cambios|Sem alterações|Aucun changement|Keine Änderungen|Без изменений|没有更改|沒有變更|変更なし|변경 없음|Geen wijzigingen
Controls|Controles|Controles|Contrôles|Steuerelemente|Элементы|控件|控制項|コントロール|컨트롤|Besturingselementen
Unlock|Desbloquear|Desbloquear|Déverrouiller|Entsperren|Разблокировать|解锁|解鎖|ロック解除|잠금 해제|Ontgrendelen
Lock|Bloquear|Bloquear|Verrouiller|Sperren|Заблокировать|锁定|鎖定|ロック|잠금|Vergrendelen
Move up|Subir|Mover para cima|Monter|Nach oben|Выше|上移|上移|上へ|위로|Omhoog
Move down|Bajar|Mover para baixo|Descendre|Nach unten|Ниже|下移|下移|下へ|아래로|Omlaag
Label|Etiqueta|Rótulo|Étiquette|Beschriftung|Надпись|标签|標籤|ラベル|레이블|Label
Collapse|Contraer|Recolher|Réduire|Einklappen|Свернуть|折叠|摺疊|折りたたむ|접기|Inklappen
More|Más|Mais|Plus|Mehr|Ещё|更多|更多|その他|더 보기|Meer
Show more|Mostrar más|Mostrar mais|Afficher plus|Mehr anzeigen|Показать ещё|显示更多|顯示更多|さらに表示|더 보기|Meer tonen
Import PNG|Importar PNG|Importar PNG|Importer un PNG|PNG importieren|Импорт PNG|导入 PNG|匯入 PNG|PNGを取り込む|PNG 가져오기|PNG importeren
Draw texture|Dibujar textura|Desenhar textura|Dessiner une texture|Textur zeichnen|Нарисовать текстуру|绘制纹理|繪製材質|テクスチャを描く|텍스처 그리기|Textuur tekenen
Select an image first|Selecciona primero una imagen|Selecione uma imagem primeiro|Sélectionnez d’abord une image|Zuerst ein Bild wählen|Сначала выберите изображение|请先选中图片|請先選取圖片|画像を選択してください|이미지를 먼저 선택하세요|Kies eerst een afbeelding
Drag or tap to add|Arrastra o toca para añadir|Arraste ou toque para adicionar|Glissez ou touchez pour ajouter|Zum Hinzufügen ziehen oder tippen|Перетащите или нажмите|拖动或点按添加|拖曳或點按以新增|ドラッグかタップで追加|끌거나 탭하여 추가|Sleep of tik om toe te voegen
My components|Mis componentes|Meus componentes|Mes composants|Meine Komponenten|Мои компоненты|我的组件|我的元件|マイ部品|내 구성 요소|Mijn onderdelen
Image unavailable|Imagen no disponible|Imagem indisponível|Image indisponible|Bild nicht verfügbar|Нет изображения|图片不可用|圖片無法使用|画像なし|이미지 없음|Afbeelding niet beschikbaar
Use texture|Usar textura|Usar textura|Utiliser la texture|Textur verwenden|Применить текстуру|使用纹理|使用材質|テクスチャを使用|텍스처 사용|Textuur gebruiken
View options|Opciones de vista|Opções de exibição|Options d’affichage|Ansichtsoptionen|Параметры вида|视图选项|檢視選項|表示設定|보기 옵션|Weergaveopties
Grid|Cuadrícula|Grade|Grille|Raster|Сетка|网格|格線|グリッド|격자|Raster
Snap|Ajustar|Encaixar|Aligner|Einrasten|Привязка|吸附|吸附|スナップ|맞춤|Uitlijnen
Safe area|Área segura|Área segura|Zone sûre|Sicherer Bereich|Безопасная область|安全区域|安全區域|安全領域|안전 영역|Veilige zone
GUI scale|Escala de interfaz|Escala da interface|Échelle de l’interface|UI-Skalierung|Масштаб интерфейса|界面缩放|介面縮放|UIの倍率|UI 배율|Schaal
Width|Ancho|Largura|Largeur|Breite|Ширина|宽度|寬度|幅|너비|Breedte
Height|Alto|Altura|Hauteur|Höhe|Высота|高度|高度|高さ|높이|Hoogte
Full screen|Pantalla completa|Tela cheia|Plein écran|Vollbild|Полный экран|全屏|全螢幕|全画面|전체 화면|Volledig scherm
Switch panels|Cambiar panel|Alternar painéis|Changer de panneau|Ansicht wechseln|Сменить панель|切换面板|切換面板|パネル切替|패널 전환|Paneel wisselen
Experience|Experiencia|Experiência|Expérience|Erfahrung|Опыт|经验|經驗|経験値|경험치|Ervaring
Level|Nivel|Nível|Niveau|Stufe|Уровень|等级|等級|レベル|레벨|Niveau
Title|Título|Título|Titre|Titel|Заголовок|标题|標題|タイトル|제목|Titel
Closed|Cerrado|Fechado|Fermé|Geschlossen|Закрыто|已关闭|已關閉|閉じた|닫힘|Gesloten
Restart|Reiniciar|Reiniciar|Relancer|Neu starten|Перезапустить|重启|重新啟動|再開|다시 시작|Herstarten
Crop|Recortar|Recortar|Rogner|Zuschneiden|Обрезать|裁剪|裁剪|切り抜き|자르기|Bijsnijden
Nine-slice|Nueve secciones|Nove partes|Neuf zones|Neun Segmente|Девять срезов|九宫格|九宮格|9分割|9분할|Negen vlakken
Reset|Restablecer|Redefinir|Réinitialiser|Zurücksetzen|Сбросить|重置|重設|リセット|초기화|Herstellen
`)
add(`
XP progress and an animated badge|Progreso de experiencia e insignia animada|Progresso de XP e emblema animado|Progression d’XP et badge animé|EP-Fortschritt mit animiertem Symbol|Шкала опыта и анимированный значок|经验进度与动态徽章|經驗進度與動態徽章|経験値と動くバッジ|경험치와 움직이는 배지|XP-voortgang en bewegende badge
Save options for each player|Guarda los ajustes de cada jugador|Salva opções para cada jogador|Enregistrez les options par joueur|Optionen pro Spieler speichern|Сохранение настроек для каждого игрока|为每位玩家保存设置|為每位玩家儲存設定|プレイヤー別に設定を保存|플레이어별 설정 저장|Opties per speler bewaren
Buy items with a scoreboard balance|Compra objetos con el saldo del marcador|Compre itens com saldo do placar|Achetez avec le solde du tableau des scores|Mit Punkten der Anzeigetafel einkaufen|Покупки за очки с табло|使用记分板余额购买物品|使用計分板餘額購買物品|スコアボードの残高で買い物|점수판 잔액으로 아이템 구매|Koop met je saldo op het scorebord
Two actions in a classic form|Dos acciones en un formulario clásico|Duas ações em um formulário clássico|Deux actions dans un formulaire classique|Zwei Aktionen im klassischen Formular|Два действия в обычной форме|经典表单中的两项操作|傳統表單中的兩項動作|従来のフォームで2つの操作|기본 양식에서 두 동작 제공|Twee acties in een klassiek formulier
Choose between two replies|Elige entre dos respuestas|Escolha entre duas respostas|Choisissez une des deux réponses|Zwischen zwei Antworten wählen|Выбор из двух ответов|从两个回答中选择|從兩個回答中選擇|2つの返答から選ぶ|두 답변 중 선택|Kies een van de twee antwoorden
Native hearts require testing in game|Prueba los corazones nativos en el juego|Teste os corações nativos no jogo|Testez les cœurs natifs en jeu|Herzen im Spiel testen|Проверьте встроенные сердца в игре|请在游戏中测试原生心形图标|請在遊戲中測試原生心形圖示|ゲームでハート表示を確認|게임에서 기본 하트 확인|Test de hartjes in het spel
Uses the real XP meter|Usa la experiencia real del jugador|Usa a experiência real do jogador|Utilise la vraie jauge d’XP|Zeigt die tatsächlichen EP|Показывает реальный опыт|使用实际经验条|使用實際經驗條|実際の経験値バーを使用|실제 경험치 바 사용|Gebruikt de echte XP-balk
A pinned task label|Una tarea fija en pantalla|Uma tarefa fixa na tela|Une tâche épinglée|Fest angeheftete Aufgabe|Закреплённая задача|固定任务标签|固定任務標籤|固定のタスク表示|고정된 작업 레이블|Een vastgezette taak
Two choices with a callback|Dos opciones con una acción de respuesta|Duas opções com uma ação de resposta|Deux choix avec une action en retour|Zwei Optionen mit Rückruffunktion|Два варианта с обратным вызовом|用回调处理两个选项|用回呼處理兩個選項|選択に応じて処理する二択|콜백이 있는 두 선택지|Twee keuzes met een terugroepfunctie
Show the current XP level|Muestra el nivel de experiencia actual|Mostra o nível atual de experiência|Affichez le niveau d’XP actuel|Aktuelle Erfahrungsstufe anzeigen|Текущий уровень опыта|显示当前经验等级|顯示目前經驗等級|現在の経験値レベルを表示|현재 경험치 레벨 표시|Toon het huidige XP-niveau
A reusable HUD label|Una etiqueta reutilizable del HUD|Um rótulo reutilizável do HUD|Une étiquette HUD réutilisable|Wiederverwendbare HUD-Beschriftung|Многоразовая надпись HUD|可复用的 HUD 标签|可重複使用的 HUD 標籤|再利用可能なHUDラベル|재사용 가능한 HUD 레이블|Herbruikbaar HUD-label
Change content by selection|Cambia el contenido según la selección|Altere o conteúdo conforme a seleção|Adaptez le contenu au choix|Inhalt je nach Auswahl ändern|Содержимое зависит от выбора|根据选择更改内容|依選擇變更內容|選択に応じて内容を変更|선택에 따라 내용 변경|Pas de inhoud aan de keuze aan
Select a connected player|Selecciona un jugador conectado|Selecione um jogador online|Choisissez un joueur connecté|Angemeldeten Spieler auswählen|Выбор подключённого игрока|选择在线玩家|選擇線上玩家|接続中のプレイヤーを選択|접속 중인 플레이어 선택|Kies een verbonden speler
Add two slider values|Suma el valor de dos deslizadores|Some os valores de dois controles deslizantes|Additionnez les valeurs de deux curseurs|Zwei Reglerwerte addieren|Сумма значений двух ползунков|两个滑块值相加|兩個滑桿值相加|2つのスライダー値を加算|두 슬라이더 값 더하기|Tel twee schuifwaarden op
Respond to the HUD title|Reacciona al título del HUD|Reaja ao título do HUD|Réagissez au titre du HUD|Auf den HUD-Titel reagieren|Реакция на заголовок HUD|响应 HUD 标题|回應 HUD 標題|HUDタイトルに応答|HUD 제목에 반응|Reageer op de HUD-titel
Reactive controls|Controles reactivos|Controles reativos|Contrôles réactifs|Reaktive Elemente|Реактивные элементы|响应式控件|反應式控制項|連動する要素|반응형 컨트롤|Reactieve elementen
One response on submit|Una respuesta al enviar|Uma resposta ao enviar|Une réponse à l’envoi|Eine Antwort beim Absenden|Один ответ при отправке|提交时返回一个回答|送出時回傳一個回答|送信時に1つの応答|제출 시 응답 한 개|Eén antwoord bij verzenden
Start with an empty panel|Empieza con un panel vacío|Comece com um painel vazio|Commencez par un panneau vide|Mit leerem Feld beginnen|Начните с пустой панели|从空面板开始|從空面板開始|空のパネルから開始|빈 패널로 시작|Begin met een leeg paneel
First interface|Primera interfaz|Primeira interface|Première interface|Erste Oberfläche|Первый интерфейс|第一个界面|第一個介面|初めてのUI|첫 인터페이스|Eerste interface
Start from a template, then select a control.|Empieza con una plantilla y selecciona un control.|Comece com um modelo e selecione um controle.|Choisissez un modèle, puis un contrôle.|Wähle eine Vorlage und dann ein Element.|Выберите шаблон, затем элемент.|先选择模板，再选择控件。|先選擇範本，再選取控制項。|テンプレートを選び、要素を選択します。|템플릿을 고른 후 컨트롤을 선택하세요.|Kies een sjabloon en dan een element.
Add an image|Añadir una imagen|Adicionar uma imagem|Ajouter une image|Bild hinzufügen|Добавить изображение|添加图片|新增圖片|画像を追加|이미지 추가|Afbeelding toevoegen
Choose Image and select a PNG in Textures.|Elige Imagen y selecciona un PNG en Texturas.|Escolha Imagem e selecione um PNG em Texturas.|Choisissez Image puis un PNG dans Textures.|Wähle Bild und dann unter Texturen eine PNG-Datei.|Выберите «Изображение», затем PNG в текстурах.|选择图片，再从纹理中选择 PNG。|選擇圖片，再從材質中選擇 PNG。|画像を選び、テクスチャからPNGを選択します。|이미지를 선택한 후 텍스처에서 PNG를 고르세요.|Kies Afbeelding en selecteer een PNG bij Texturen.
Create a button|Crear un botón|Criar um botão|Créer un bouton|Schaltfläche erstellen|Создать кнопку|创建按钮|建立按鈕|ボタンを作成|버튼 만들기|Knop maken
Use a form. Choose Button to add a response.|En un formulario, elige Botón para añadir una respuesta.|Em um formulário, escolha Botão para adicionar uma resposta.|Dans un formulaire, ajoutez un bouton de réponse.|Füge einem Formular eine Schaltfläche für die Antwort hinzu.|Выберите кнопку в форме, чтобы добавить ответ.|在表单中选择按钮来添加回答。|在表單中選擇按鈕來新增回答。|フォームでボタンを選び、応答を追加します。|양식에서 버튼을 선택하여 응답을 추가하세요.|Kies Knop in een formulier om een reactie toe te voegen.
Add an event|Añadir un evento|Adicionar um evento|Ajouter un événement|Ereignis hinzufügen|Добавить событие|添加事件|新增事件|イベントを追加|이벤트 추가|Gebeurtenis toevoegen
Select a button and choose an action.|Selecciona un botón y elige una acción.|Selecione um botão e escolha uma ação.|Sélectionnez un bouton et choisissez une action.|Wähle eine Schaltfläche und eine Aktion.|Выберите кнопку и действие.|选择按钮和操作。|選取按鈕與動作。|ボタンを選び、操作を指定します。|버튼을 선택한 후 동작을 고르세요.|Kies een knop en een actie.
Custom bar|Barra personalizada|Barra personalizada|Barre personnalisée|Eigene Leiste|Своя шкала|自定义进度条|自訂進度條|カスタムバー|사용자 지정 바|Eigen balk
Choose Energy bar. Its width follows XP.|Elige Barra de energía. El ancho cambia con la experiencia.|Escolha Barra de energia. A largura acompanha a experiência.|Choisissez la barre d’énergie. Sa largeur suit l’XP.|Wähle die Energieleiste. Die Breite folgt den EP.|Выберите шкалу энергии. Её ширина зависит от опыта.|选择能量条，宽度随经验变化。|選擇能量條，寬度隨經驗變化。|エネルギーバーの幅は経験値で変わります。|에너지 바를 선택하세요. 너비는 경험치에 따라 변해요.|Kies de energiebalk. De breedte volgt je XP.
Dynamic form|Formulario dinámico|Formulário dinâmico|Formulaire dynamique|Dynamisches Formular|Динамическая форма|动态表单|動態表單|動的フォーム|동적 양식|Dynamisch formulier
Choose Settings menu. Toggle music in Preview.|Elige Menú de ajustes. Activa o desactiva la música en Vista previa.|Escolha Menu de configurações. Alterne a música na Prévia.|Dans les paramètres, testez la musique en aperçu.|Teste im Einstellungsmenü den Musikschalter in der Vorschau.|В меню настроек переключите музыку в предпросмотре.|选择设置菜单，在预览中切换音乐。|選擇設定選單，在預覽中切換音樂。|設定メニューのプレビューで音楽を切り替えます。|설정 메뉴의 미리 보기에서 음악을 전환하세요.|Kies het instellingenmenu en schakel muziek in de voorvertoning in of uit.
Build a shop|Crear una tienda|Criar uma loja|Créer une boutique|Laden erstellen|Создать магазин|创建商店|建立商店|ショップを作成|상점 만들기|Winkel maken
Choose Interactive shop, select a product and set its cost.|Elige Tienda interactiva, selecciona un producto y fija el precio.|Escolha Loja interativa, selecione um produto e defina o preço.|Dans la boutique interactive, choisissez un produit et fixez son prix.|Wähle im interaktiven Laden ein Produkt und lege den Preis fest.|В интерактивном магазине выберите товар и задайте цену.|选择互动商店，选择商品并设置价格。|選擇互動商店，選擇商品並設定價格。|ショップで商品を選び、価格を設定します。|상점에서 상품을 고르고 가격을 설정하세요.|Kies in de interactieve winkel een product en stel de prijs in.
Import a file or open a project interface.|Importa un archivo o abre una interfaz del proyecto.|Importe um arquivo ou abra uma interface do projeto.|Importez un fichier ou ouvrez une interface du projet.|Importiere eine Datei oder öffne eine Oberfläche im Projekt.|Импортируйте файл или откройте интерфейс проекта.|导入文件或打开项目界面。|匯入檔案或開啟專案介面。|ファイルを取り込むかプロジェクトのUIを開きます。|파일을 가져오거나 프로젝트의 인터페이스를 여세요.|Importeer een bestand of open een projectinterface.
Test in Minecraft|Probar en Minecraft|Testar no Minecraft|Tester dans Minecraft|In Minecraft testen|Проверить в Minecraft|在 Minecraft 中测试|在 Minecraft 中測試|Minecraftでテスト|Minecraft에서 테스트|Testen in Minecraft
Review files, save, then use Live Sync.|Revisa los archivos, guarda y utiliza Live Sync.|Revise os arquivos, salve e use o Live Sync.|Vérifiez les fichiers, enregistrez et lancez Live Sync.|Prüfe und speichere die Dateien. Verwende dann Live Sync.|Проверьте файлы, сохраните и используйте Live Sync.|检查并保存文件后使用 Live Sync。|檢查並儲存檔案後使用 Live Sync。|ファイルを確認して保存後、Live Syncを使います。|파일을 검토하고 저장한 후 Live Sync를 사용하세요.|Controleer en bewaar de bestanden en gebruik Live Sync.
Storage full. Export a copy.|Espacio agotado. Exporta una copia.|Armazenamento cheio. Exporte uma cópia.|Stockage plein. Exportez une copie.|Speicher voll. Exportiere eine Kopie.|Память заполнена. Экспортируйте копию.|存储已满，请导出副本。|儲存空間已滿，請匯出副本。|空き容量がありません。コピーを出力してください。|저장 공간이 가득 찼습니다. 사본을 내보내세요.|Opslag vol. Exporteer een kopie.
Leave this design? A recovery copy stays on this device.|¿Salir de este diseño? Quedará una copia de recuperación en este dispositivo.|Sair deste design? Uma cópia de recuperação ficará neste dispositivo.|Quitter cette création ? Une copie de récupération restera sur cet appareil.|Entwurf verlassen? Eine Wiederherstellungskopie bleibt auf dem Gerät.|Закрыть проект? Копия для восстановления останется на устройстве.|要离开设计吗？此设备将保留恢复副本。|要離開設計嗎？此裝置會保留復原副本。|編集を終了しますか？この端末に復元用コピーが残ります。|디자인을 닫을까요? 복구용 사본이 이 기기에 남습니다.|Dit ontwerp verlaten? Een herstelkopie blijft op dit apparaat.
Discard draft?|¿Descartar el borrador?|Descartar rascunho?|Supprimer le brouillon ?|Entwurf verwerfen?|Удалить черновик?|放弃草稿？|捨棄草稿？|下書きを破棄しますか？|초안을 삭제할까요?|Concept weggooien?
Saved interfaces will appear here.|Aquí aparecerán tus interfaces guardadas.|As interfaces salvas aparecerão aqui.|Les interfaces enregistrées apparaîtront ici.|Hier erscheinen gespeicherte Oberflächen.|Здесь появятся сохранённые интерфейсы.|已保存的界面将显示在这里。|儲存的介面將顯示在這裡。|保存したUIをここに表示します。|저장한 인터페이스가 여기에 표시됩니다.|Opgeslagen interfaces komen hier.
Restore the backup from before your last save?|¿Restaurar la copia de seguridad anterior al último guardado?|Restaurar o backup anterior ao último salvamento?|Restaurer la copie antérieure au dernier enregistrement ?|Sicherung vor dem letzten Speichern wiederherstellen?|Восстановить копию до последнего сохранения?|恢复上次保存前的备份？|還原上次儲存前的備份？|前回の保存直前のバックアップに戻しますか？|마지막 저장 전 백업을 복원할까요?|Back-up van vóór de laatste opslag herstellen?
File too large|Archivo demasiado grande|Arquivo muito grande|Fichier trop volumineux|Datei zu groß|Файл слишком большой|文件过大|檔案過大|ファイルが大きすぎます|파일이 너무 큽니다|Bestand te groot
Imported as a copy. Review the code before saving.|Se importó una copia. Revisa el código antes de guardar.|Uma cópia foi importada. Revise o código antes de salvar.|Copie importée. Vérifiez le code avant d’enregistrer.|Kopie importiert. Prüfe vor dem Speichern den Code.|Импортирована копия. Проверьте код перед сохранением.|已导入副本。保存前请检查代码。|已匯入副本。儲存前請檢查程式碼。|コピーを取り込みました。保存前にコードを確認してください。|사본을 가져왔습니다. 저장하기 전에 코드를 검토하세요.|Als kopie geïmporteerd. Controleer de code voor het opslaan.
Use HUD for screen positions or a form for interactive controls.|Usa el HUD para colocar elementos libremente o un formulario para controles interactivos.|Use o HUD para posicionar elementos ou um formulário para controles interativos.|Le HUD place les éléments à l’écran. Les formulaires proposent des contrôles interactifs.|Mit dem HUD platzierst du Elemente auf dem Bildschirm. Formulare bieten interaktive Elemente.|В HUD можно задавать положение на экране, а в форме — добавлять интерактивные элементы.|使用 HUD 定位屏幕元素，使用表单添加交互控件。|使用 HUD 定位畫面元素，用表單新增互動控制項。|画面上の配置にはHUD、操作できる要素にはフォームを使います。|화면 배치에는 HUD를, 상호 작용에는 양식을 사용하세요.|Gebruik de HUD voor schermposities en formulieren voor interactieve elementen.
Inventory / Pause / Main menu|Inventario / Pausa / Menú principal|Inventário / Pausa / Menu principal|Inventaire / Pause / Menu principal|Inventar / Pause / Hauptmenü|Инвентарь / Пауза / Главное меню|物品栏 / 暂停 / 主菜单|物品欄 / 暫停 / 主選單|持ち物 / 一時停止 / メインメニュー|인벤토리 / 일시 정지 / 메인 메뉴|Inventaris / Pauze / Hoofdmenu
Open an existing UI file. Native screens may ignore JSON changes. Use targeted modifications and test in game.|Abre una interfaz existente. Algunas pantallas nativas pueden ignorar los cambios en JSON. Haz cambios puntuales y pruébalos en el juego.|Abra uma interface existente. Telas nativas podem ignorar mudanças no JSON. Faça alterações pontuais e teste no jogo.|Ouvrez un fichier d’interface existant. Les écrans natifs peuvent ignorer le JSON. Testez chaque modification en jeu.|Öffne eine UI-Datei. Native Ansichten können JSON-Änderungen ignorieren. Teste gezielte Änderungen im Spiel.|Откройте файл интерфейса. Игра может игнорировать изменения JSON на встроенных экранах. Проверяйте точечные правки в игре.|打开已有界面文件。原生屏幕可能忽略 JSON 更改，请逐项修改并在游戏中测试。|開啟既有介面檔。原生畫面可能忽略 JSON 變更，請逐項修改並在遊戲中測試。|既存のUIファイルを開きます。標準画面はJSON変更を無視する場合があります。部分ごとにゲームで確認してください。|기존 UI 파일을 여세요. 기본 화면은 JSON 변경을 무시할 수 있습니다. 부분적으로 수정하고 게임에서 확인하세요.|Open een bestaand UI-bestand. Ingebouwde schermen kunnen JSON-wijzigingen negeren. Test gerichte wijzigingen in het spel.
Share a data template through the existing GitHub review. Inspect the files before saving.|Comparte una plantilla de datos mediante el proceso de revisión de GitHub. Revisa los archivos antes de guardar.|Compartilhe um modelo de dados pelo processo de revisão no GitHub. Verifique os arquivos antes de salvar.|Partagez un modèle de données via la révision GitHub. Examinez les fichiers avant d’enregistrer.|Teile eine Datenvorlage über die GitHub-Prüfung. Kontrolliere die Dateien vor dem Speichern.|Поделитесь шаблоном через проверку на GitHub. Проверьте файлы перед сохранением.|通过 GitHub 审核分享数据模板。保存前请检查文件。|透過 GitHub 審查分享資料範本。儲存前請檢查檔案。|GitHubのレビューを通してテンプレートを共有します。保存前にファイルを確認してください。|GitHub 검토를 통해 데이터 템플릿을 공유하세요. 저장 전에 파일을 확인하세요.|Deel een gegevenssjabloon via de GitHub-beoordeling. Controleer bestanden voor het opslaan.
Community proposals|Propuestas de la comunidad|Propostas da comunidade|Propositions de la communauté|Community-Vorschläge|Предложения сообщества|社区提案|社群提案|コミュニティの提案|커뮤니티 제안|Communityvoorstellen
Finish editing the code or leave preview first.|Primero termina de editar el código o sal de la vista previa.|Termine a edição do código ou saia da prévia primeiro.|Terminez la modification du code ou quittez l’aperçu.|Beende zuerst die Codebearbeitung oder verlasse die Vorschau.|Завершите правку кода или выйдите из предпросмотра.|请先结束代码编辑或退出预览。|請先結束程式碼編輯或離開預覽。|先にコード編集かプレビューを終了してください。|먼저 코드 편집을 마치거나 미리 보기를 종료하세요.|Rond de codebewerking af of verlaat eerst de voorvertoning.
Protected control|Control protegido|Controle protegido|Contrôle protégé|Geschütztes Element|Защищённый элемент|受保护的控件|受保護的控制項|保護された要素|보호된 컨트롤|Beveiligd element
Unsupported control|Control no compatible|Controle incompatível|Contrôle non pris en charge|Nicht unterstütztes Element|Неподдерживаемый элемент|不支持的控件|不支援的控制項|未対応の要素|지원되지 않는 컨트롤|Niet-ondersteund element
Approximation only. Test in Minecraft.|Vista aproximada. Prueba el resultado en Minecraft.|Apenas uma aproximação. Teste no Minecraft.|Aperçu approximatif. Testez dans Minecraft.|Ungefähre Vorschau. In Minecraft testen.|Приблизительный вид. Проверьте в Minecraft.|仅供参考。请在 Minecraft 中测试。|僅供參考。請在 Minecraft 中測試。|概算表示です。Minecraftで確認してください。|대략적인 모습입니다. Minecraft에서 확인하세요.|Benadering. Test in Minecraft.
Check the code first|Revisa primero el código|Verifique o código primeiro|Vérifiez le code d’abord|Zuerst den Code prüfen|Сначала проверьте код|请先检查代码|請先檢查程式碼|先にコードを確認|코드를 먼저 확인하세요|Controleer eerst de code
No issues found in these checks.|Estas comprobaciones no detectaron problemas.|Estas verificações não detectaram problemas.|Ces vérifications n’ont détecté aucun problème.|Diese Prüfungen haben keine Probleme erkannt.|Эти проверки не выявили проблем.|这些检查没有发现问题。|這些檢查未發現問題。|今回の確認で問題は見つかりませんでした。|이번 검사에서 문제가 발견되지 않았습니다.|Deze controles vonden geen problemen.
No editable controls|No hay controles editables|Nenhum controle editável|Aucun contrôle modifiable|Keine bearbeitbaren Elemente|Нет доступных для правки элементов|没有可编辑的控件|沒有可編輯的控制項|編集可能な要素なし|편집 가능한 컨트롤 없음|Geen bewerkbare elementen
Last valid preview|Última vista previa válida|Última prévia válida|Dernier aperçu valide|Letzte gültige Vorschau|Последний корректный предпросмотр|上次有效预览|上次有效預覽|直近の有効なプレビュー|마지막 유효 미리 보기|Laatste geldige voorvertoning
Export the template, remove personal data and review it on GitHub before submitting.|Exporta la plantilla, elimina los datos personales y revísala en GitHub antes de enviarla.|Exporte o modelo, remova dados pessoais e revise no GitHub antes de enviar.|Exportez le modèle, supprimez les données personnelles et vérifiez-le sur GitHub avant envoi.|Exportiere die Vorlage, entferne persönliche Daten und prüfe sie vor dem Senden auf GitHub.|Экспортируйте шаблон, удалите личные данные и проверьте его на GitHub перед отправкой.|导出模板，删除个人数据，提交前在 GitHub 上检查。|匯出範本，移除個人資料，提交前在 GitHub 上檢查。|テンプレートを書き出し、個人情報を削除して送信前にGitHubで確認してください。|템플릿을 내보내고 개인 정보를 지운 후 제출 전에 GitHub에서 검토하세요.|Exporteer het sjabloon, verwijder persoonsgegevens en controleer het op GitHub voordat je het indient.
Compare files before saving. A local backup lets you undo the last save.|Compara los archivos antes de guardar. Una copia local permite deshacer el último guardado.|Compare os arquivos antes de salvar. Um backup local permite desfazer o último salvamento.|Comparez les fichiers avant d’enregistrer. Une copie locale permet d’annuler le dernier enregistrement.|Vergleiche die Dateien vor dem Speichern. Mit der lokalen Sicherung kannst du den letzten Speichervorgang rückgängig machen.|Сравните файлы перед сохранением. Локальная копия позволит отменить последнее сохранение.|保存前请比较文件。本地备份可撤销上次保存。|儲存前請比較檔案。本機備份可復原上次儲存。|保存する前にファイルを比較してください。端末内のバックアップで直近の保存を取り消せます。|저장 전에 파일을 비교하세요. 로컬 백업으로 마지막 저장을 취소할 수 있습니다.|Vergelijk bestanden voor het opslaan. Met een lokale kopie kun je de laatste opslag terugdraaien.
Script dependencies or modules will change. Review the manifest.|Cambiarán las dependencias o los módulos del script. Revisa el manifiesto.|Dependências ou módulos do script vão mudar. Revise o manifesto.|Les dépendances ou les modules du script vont changer. Vérifiez le manifeste.|Skriptabhängigkeiten oder Module ändern sich. Prüfe das Manifest.|Зависимости или модули скрипта изменятся. Проверьте манифест.|脚本依赖项或模块将更改。请检查清单。|指令碼相依項或模組將變更，請檢查資訊清單。|スクリプトの依存関係かモジュールが変わります。マニフェストを確認してください。|스크립트 종속성이나 모듈이 변경됩니다. 매니페스트를 검토하세요.|Scriptafhankelijkheden of modules veranderen. Controleer het manifest.
Imported script. Review its behavior before running it in Minecraft.|Script importado. Revisa su comportamiento antes de ejecutarlo en Minecraft.|Script importado. Revise seu comportamento antes de executá-lo no Minecraft.|Script importé. Vérifiez son comportement avant de l’exécuter dans Minecraft.|Importiertes Skript. Prüfe seine Funktion vor dem Ausführen in Minecraft.|Скрипт импортирован. Проверьте его поведение до запуска в Minecraft.|脚本已导入。在 Minecraft 中运行前请检查其行为。|指令碼已匯入。在 Minecraft 中執行前請檢查其行為。|取り込んだスクリプトはMinecraftで実行する前に動作を確認してください。|가져온 스크립트를 Minecraft에서 실행하기 전에 동작을 검토하세요.|Geïmporteerd script. Controleer de werking voordat je het in Minecraft uitvoert.
`)
add(`
Interactive|Interactivo|Interativo|Interactif|Interaktiv|Интерактивный|交互|互動|インタラクティブ|상호 작용|Interactief
`)
add(`
Offset|Desplazamiento|Deslocamento|Décalage|Versatz|Смещение|偏移|位移|オフセット|오프셋|Verschuiving
Size|Tamaño|Tamanho|Taille|Größe|Размер|大小|大小|サイズ|크기|Grootte
Delay|Retardo|Atraso|Délai|Verzögerung|Задержка|延迟|延遲|遅延|지연|Vertraging
Repeat|Repeticiones|Repetições|Répétitions|Wiederholungen|Повторы|重复|重複|繰り返し|반복|Herhalingen
From|Desde|De|Départ|Von|От|从|從|開始|시작|Van
To|Hasta|Até|Fin|Bis|До|到|到|終了|끝|Tot
Minimum|Mínimo|Mínimo|Minimum|Minimum|Минимум|最小值|最小值|最小|최소|Minimum
Maximum|Máximo|Máximo|Maximum|Maximum|Максимум|最大值|最大值|最大|최대|Maximum
Prefix|Prefijo|Prefixo|Préfixe|Präfix|Префикс|前缀|前綴|接頭辞|접두사|Voorvoegsel
Suffix|Sufijo|Sufixo|Suffixe|Suffix|Суффикс|后缀|後綴|接尾辞|접미사|Achtervoegsel
Left|Izquierda|Esquerda|Gauche|Links|Слева|左|左|左|왼쪽|Links
Right|Derecha|Direita|Droite|Rechts|Справа|右|右|右|오른쪽|Rechts
Top|Arriba|Acima|Haut|Oben|Сверху|上|上|上|위|Boven
Bottom|Abajo|Abaixo|Bas|Unten|Снизу|下|下|下|아래|Onder
Center horizontally|Centrar horizontalmente|Centralizar na horizontal|Centrer horizontalement|Horizontal zentrieren|По центру по горизонтали|水平居中|水平置中|左右中央|가로 가운데|Horizontaal centreren
Center vertically|Centrar verticalmente|Centralizar na vertical|Centrer verticalement|Vertikal zentrieren|По центру по вертикали|垂直居中|垂直置中|上下中央|세로 가운데|Verticaal centreren
Distribute horizontally|Distribuir horizontalmente|Distribuir na horizontal|Répartir horizontalement|Horizontal verteilen|Распределить по горизонтали|水平分布|水平分佈|左右均等|가로 분배|Horizontaal verdelen
Distribute vertically|Distribuir verticalmente|Distribuir na vertical|Répartir verticalement|Vertikal verteilen|Распределить по вертикали|垂直分布|垂直分佈|上下均等|세로 분배|Verticaal verdelen
Vertical|Vertical|Vertical|Vertical|Vertikal|Вертикально|垂直|垂直|縦|세로|Verticaal
Horizontal|Horizontal|Horizontal|Horizontal|Horizontal|Горизонтально|水平|水平|横|가로|Horizontaal
Flipbook|Secuencia de imágenes|Sequência de imagens|Séquence d’images|Bildfolge|Кадры|序列帧|影格序列|連続画像|프레임|Beeldreeks
Not|Negar|Negar|Non|Nicht|Не|非|非|否定|아님|Niet
And|Y|E|Et|Und|И|与|且|かつ|그리고|En
Or|O|Ou|Ou|Oder|Или|或|或|または|또는|Of
Join text|Unir texto|Juntar texto|Joindre le texte|Text verbinden|Соединить текст|合并文本|合併文字|文字列結合|문자열 연결|Tekst combineren
Design canvas|Lienzo de diseño|Tela de design|Zone de création|Arbeitsfläche|Холст|设计画布|設計畫布|キャンバス|디자인 캔버스|Ontwerpvlak
Too deep|Demasiados niveles|Excesso de níveis
Invalid document|Documento no válido|Documento inválido
Invalid number|Número no válido|Número inválido
Duplicate or invalid control|Control duplicado o no válido|Controle duplicado ou inválido
Missing or circular parent|Falta el elemento padre o hay un ciclo|Elemento pai ausente ou circular
Different interface type|Tipo de interfaz diferente|Tipo de interface diferente
Choose siblings|Selecciona elementos del mismo nivel y contenedor|Selecione elementos do mesmo nível e contêiner
Check external reference|Revisa la referencia externa|Verifique a referência externa
Unknown reference|Referencia desconocida|Referência desconhecida
Outside preview|Fuera de la vista previa|Fora da prévia
Binding loop|Vínculo circular|Vínculo circular
Missing pack|Falta el paquete|Pacote ausente
Cancelled|Cancelado|Cancelado
Too many files|Demasiados archivos|Arquivos demais
Unsafe path|Ruta no segura|Caminho inseguro
Unsupported file|Archivo no compatible|Arquivo incompatível
Protected file|Archivo protegido|Arquivo protegido
Use a different name|Usa otro nombre|Use outro nome
UI document expected|Se esperaba un documento de interfaz|Era esperado um documento de interface
`)
add(`
Button|Botón|Botão|Bouton|Schaltfläche|Кнопка|按钮|按鈕|ボタン|버튼|Knop
Image|Imagen|Imagem|Image|Bild|Изображение|图片|圖片|画像|이미지|Afbeelding
Panel|Panel|Painel|Panneau|Bedienfeld|Панель|面板|面板|パネル|패널|Paneel
Stack panel|Panel en pila|Painel empilhado|Pile|Stapelfeld|Стопка|堆叠面板|堆疊面板|スタック|스택 패널|Stapel
Toggle|Interruptor|Interruptor|Interrupteur|Schalter|Переключатель|开关|開關|スイッチ|스위치|Schakelaar
Slider|Deslizador|Controle deslizante|Curseur|Schieberegler|Ползунок|滑块|滑桿|スライダー|슬라이더|Schuifregelaar
Input panel|Panel de entrada|Painel de entrada|Panneau de saisie|Eingabefeld|Панель ввода|输入面板|輸入面板|入力パネル|입력 패널|Invoerpaneel
Text field|Campo de texto|Campo de texto|Zone de texte|Textfeld|Текстовое поле|文本框|文字欄位|テキスト欄|텍스트 필드|Tekstveld
Dropdown|Lista desplegable|Lista suspensa|Liste déroulante|Auswahlliste|Список|下拉框|下拉選單|ドロップダウン|목록|Keuzelijst
Header|Encabezado|Cabeçalho|En-tête|Überschrift|Заголовок|标题栏|標頭|見出し|머리글|Kop
Divider|Separador|Divisor|Séparateur|Trennlinie|Разделитель|分隔线|分隔線|区切り線|구분선|Scheiding
Spacer|Espaciador|Espaço|Espace|Abstand|Отступ|间距|間距|スペース|여백|Ruimte
Close button|Botón de cierre|Botão de fechar|Bouton de fermeture|Schließen-Taste|Кнопка закрытия|关闭按钮|關閉按鈕|閉じるボタン|닫기 버튼|Sluitknop
Button row|Fila de botones|Linha de botões|Rangée de boutons|Schaltflächenreihe|Ряд кнопок|按钮行|按鈕列|ボタン列|버튼 행|Knoppenrij
Read only|Solo lectura|Somente leitura|Lecture seule|Schreibgeschützt|Только чтение|只读|唯讀|読取専用|읽기 전용|Alleen lezen
Namespace|Espacio de nombres|Espaço de nomes|Espace de noms|Namensraum|Пространство имён|命名空间|命名空間|名前空間|네임스페이스|Naamruimte
Register|Registrar|Registrar|Enregistrer|Registrieren|Зарегистрировать|注册|註冊|登録|등록|Registreren
Global variables|Variables globales|Variáveis globais|Variables globales|Globale Variablen|Глобальные переменные|全局变量|全域變數|グローバル変数|전역 변수|Globale variabelen
Body|Contenido|Conteúdo|Contenu|Inhalt|Содержание|内容|內容|本文|본문|Inhoud
Server UI|Interfaz del servidor|Interface do servidor|Interface serveur|Server-UI|Интерфейс сервера|服务器界面|伺服器介面|サーバーUI|서버 UI|Serverinterface
Use item|Usar objeto|Usar item|Utiliser l’objet|Gegenstand benutzen|Использовать предмет|使用物品|使用物品|アイテム使用|아이템 사용|Voorwerp gebruiken
Language|Lenguaje|Linguagem|Langage|Sprache|Язык|语言|語言|言語|언어|Taal
Select a control|Selecciona un control|Selecione um controle|Sélectionnez un contrôle|Element wählen|Выберите элемент|选择控件|選擇控制項|要素を選択|컨트롤 선택|Kies een element
Locked|Bloqueado|Bloqueado|Verrouillé|Gesperrt|Заблокировано|已锁定|已鎖定|ロック中|잠김|Vergrendeld
Texture|Textura|Textura|Texture|Textur|Текстура|纹理|材質|テクスチャ|텍스처|Textuur
Pack UUID|UUID del paquete|UUID do pacote|UUID du pack|Paket-UUID|UUID пакета|包 UUID|套件 UUID|パックUUID|팩 UUID|Pakket-UUID
Direction|Dirección|Direção|Direction|Richtung|Направление|方向|方向|方向|방향|Richting
Color|Color|Cor|Couleur|Farbe|Цвет|颜色|顏色|色|색상|Kleur
Opacity|Opacidad|Opacidade|Opacité|Deckkraft|Непрозрачность|不透明度|不透明度|不透明度|불투명도|Dekking
Layer|Capa|Camada|Calque|Ebene|Слой|图层|圖層|レイヤー|레이어|Laag
Visible|Visible|Visível|Visible|Sichtbar|Видимый|可见|可見|表示|보임|Zichtbaar
Enabled|Activado|Ativado|Activé|Aktiviert|Включено|已启用|已啟用|有効|활성|Ingeschakeld
Layout|Distribución|Disposição|Disposition|Layout|Разметка|布局|版面|レイアウト|레이아웃|Indeling
Parent|Elemento padre|Elemento pai|Parent|Übergeordnet|Родитель|父级|父層|親要素|부모|Bovenliggend
Container|Contenedor|Contêiner|Conteneur|Container|Контейнер|容器|容器|コンテナ|컨테이너|Container
Control|Control|Controle|Contrôle|Element|Элемент|控件|控制項|要素|컨트롤|Element
Keep position|Mantener posición|Manter posição|Garder la position|Position behalten|Сохранить позицию|保持位置|保持位置|位置を保持|위치 유지|Positie behouden
Relative|Relativo|Relativo|Relatif|Relativ|Относительный|相对|相對|相対|상대|Relatief
Fixed|Fijo|Fixo|Fixe|Fest|Фиксированный|固定|固定|固定|고정|Vast
Fit content|Ajustar al contenido|Ajustar ao conteúdo|Adapter au contenu|An Inhalt anpassen|По содержимому|适应内容|符合內容|内容に合わせる|내용 맞춤|Passend maken
Anchors follow their parent when the screen changes.|Los anclajes siguen al elemento padre cuando cambia el tamaño de la pantalla.|As âncoras acompanham o elemento pai quando a tela muda.|Les ancrages suivent le parent quand l’écran change de taille.|Anker folgen dem übergeordneten Element, wenn sich die Bildschirmgröße ändert.|При изменении размера экрана привязки следуют за родителем.|屏幕大小变化时，锚点将跟随父元素。|畫面大小變更時，錨點會跟隨父元素。|画面サイズが変わるとアンカーは親要素に合わせて動きます。|화면 크기가 바뀌면 앵커가 부모 요소를 따라갑니다.|Ankers volgen het bovenliggende element bij een ander schermformaat.
XP progress|Progreso de experiencia|Progresso de XP|Progression d’XP|EP-Fortschritt|Прогресс опыта|经验进度|經驗進度|経験値の進行|경험치 진행률|XP-voortgang
Player level|Nivel del jugador|Nível do jogador|Niveau du joueur|Spielerstufe|Уровень игрока|玩家等级|玩家等級|プレイヤーレベル|플레이어 레벨|Spelersniveau
HUD visible|HUD visible|HUD visível|HUD visible|HUD sichtbar|HUD виден|HUD 可见|HUD 可見|HUD表示|HUD 표시|HUD zichtbaar
Survival UI|Interfaz de supervivencia|Interface de sobrevivência|Interface de survie|Überlebens-UI|Интерфейс выживания|生存界面|生存介面|サバイバルUI|생존 UI|Overlevingsinterface
Spectator mode|Modo espectador|Modo espectador|Mode spectateur|Zuschauermodus|Режим наблюдателя|旁观模式|旁觀模式|観戦モード|관전자 모드|Toeschouwermodus
Source|Origen|Origem|Source|Quelle|Источник|来源|來源|ソース|소스|Bron
Property|Propiedad|Propriedade|Propriété|Eigenschaft|Свойство|属性|屬性|プロパティ|속성|Eigenschap
Add binding|Añadir vínculo|Adicionar vínculo|Ajouter une liaison|Bindung hinzufügen|Добавить привязку|添加绑定|新增繫結|関連付けを追加|바인딩 추가|Koppeling toevoegen
Inheritance|Herencia|Herança|Héritage|Vererbung|Наследование|继承|繼承|継承|상속|Overerving
Animation|Animación|Animação|Animation|Animation|Анимация|动画|動畫|アニメーション|애니메이션|Animatie
Duration|Duración|Duração|Durée|Dauer|Длительность|时长|時間長度|長さ|지속 시간|Duur
Easing|Curva de transición|Curva de transição|Courbe|Verlauf|Сглаживание|缓动|緩動|イージング|가속도|Bewegingscurve
Add step|Añadir paso|Adicionar etapa|Ajouter une étape|Schritt hinzufügen|Добавить шаг|添加步骤|新增步驟|ステップを追加|단계 추가|Stap toevoegen
Step|Paso|Etapa|Étape|Schritt|Шаг|步骤|步驟|ステップ|단계|Stap
Option|Opción|Opção|Option|Option|Вариант|选项|選項|選択肢|옵션|Optie
Add option|Añadir opción|Adicionar opção|Ajouter une option|Option hinzufügen|Добавить вариант|添加选项|新增選項|選択肢を追加|옵션 추가|Optie toevoegen
Default|Valor inicial|Valor inicial|Valeur initiale|Startwert|Начальное значение|默认值|預設值|初期値|초깃값|Beginwaarde
Remember per player|Guardar por jugador|Salvar por jogador|Mémoriser par joueur|Pro Spieler merken|Сохранять для игрока|按玩家保存|依玩家儲存|プレイヤーごとに保存|플레이어별 저장|Per speler opslaan
Tooltip|Texto de ayuda|Dica|Infobulle|Hinweis|Подсказка|提示|提示|ヒント|도움말|Knopinfo
Add button|Añadir botón|Adicionar botão|Ajouter un bouton|Schaltfläche hinzufügen|Добавить кнопку|添加按钮|新增按鈕|ボタンを追加|버튼 추가|Knop toevoegen
Scoreboard|Marcador|Placar|Tableau des scores|Punktetafel|Табло|记分板|計分板|スコアボード|점수판|Scorebord
Operator|Operador|Operador|Opérateur|Operator|Оператор|运算符|運算子|演算子|연산자|Operator
Compare with|Comparar con|Comparar com|Comparer avec|Vergleichen mit|Сравнить с|比较对象|比較對象|比較対象|비교 대상|Vergelijken met
Constant|Constante|Constante|Constante|Konstante|Константа|常量|常數|定数|상수|Constante
Value|Valor|Valor|Valeur|Wert|Значение|值|值|値|값|Waarde
Objective|Objetivo|Objetivo|Objectif|Ziel|Цель|目标|目標|目標|목표|Doel
Action|Acción|Ação|Action|Aktion|Действие|操作|動作|操作|동작|Actie
Message|Mensaje|Mensagem|Message|Nachricht|Сообщение|消息|訊息|メッセージ|메시지|Bericht
Item|Objeto|Item|Objet|Gegenstand|Предмет|物品|物品|アイテム|아이템|Voorwerp
Amount|Cantidad|Quantidade|Quantité|Anzahl|Количество|数量|數量|数量|수량|Aantal
Price|Precio|Preço|Prix|Preis|Цена|价格|價格|価格|가격|Prijs
Not enough|Saldo insuficiente|Saldo insuficiente|Solde insuffisant|Zu wenig Guthaben|Недостаточно средств|余额不足|餘額不足|残高不足|잔액 부족|Onvoldoende saldo
Interface ID|ID de la interfaz|ID da interface|ID de l’interface|UI-ID|ID интерфейса|界面 ID|介面 ID|UI ID|인터페이스 ID|Interface-ID
Target|Destino|Destino|Cible|Ziel|Получатель|目标|目標|対象|대상|Doel
Form events|Eventos del formulario|Eventos do formulário|Événements du formulaire|Formularereignisse|События формы|表单事件|表單事件|フォームイベント|양식 이벤트|Formuliergebeurtenissen
On open|Al abrir|Ao abrir|À l’ouverture|Beim Öffnen|При открытии|打开时|開啟時|開いた時|열 때|Bij openen
On close|Al cerrar|Ao fechar|À la fermeture|Beim Schließen|При закрытии|关闭时|關閉時|閉じた時|닫을 때|Bij sluiten
Sound|Sonido|Som|Son|Ton|Звук|声音|聲音|音|소리|Geluid
Condition|Condición|Condição|Condition|Bedingung|Условие|条件|條件|条件|조건|Voorwaarde
Comparison|Comparación|Comparação|Comparaison|Vergleich|Сравнение|比较|比較|比較|비교|Vergelijking
Condition failed|No se cumplió la condición|Condição não atendida|Condition non remplie|Bedingung nicht erfüllt|Условие не выполнено|条件未满足|條件未符合|条件未達|조건 불충족|Voorwaarde niet voldaan
On text changed|Al cambiar el texto|Ao alterar o texto|Au changement de texte|Bei Textänderung|При изменении текста|文本改变时|文字變更時|文字変更時|텍스트 변경 시|Bij tekstwijziging
On selection changed|Al cambiar la selección|Ao alterar a seleção|Au changement de sélection|Bei Auswahländerung|При изменении выбора|选择改变时|選項變更時|選択変更時|선택 변경 시|Bij gewijzigde keuze
On toggle|Al alternar|Ao alternar|Au basculement|Beim Umschalten|При переключении|切换时|切換時|切替時|전환 시|Bij wisselen
None|Ninguno|Nenhum|Aucun|Keine|Нет|无|無|なし|없음|Geen
Send message|Enviar mensaje|Enviar mensagem|Envoyer un message|Nachricht senden|Отправить сообщение|发送消息|傳送訊息|メッセージを送信|메시지 보내기|Bericht verzenden
Action bar|Barra de acción|Barra de ação|Barre d’action|Aktionsleiste|Строка действий|操作栏|動作列|アクションバー|액션바|Actiebalk
Play sound|Reproducir sonido|Reproduzir som|Jouer un son|Ton abspielen|Воспроизвести звук|播放声音|播放聲音|音を再生|소리 재생|Geluid afspelen
Give item|Dar objeto|Dar item|Donner un objet|Gegenstand geben|Выдать предмет|给予物品|給予物品|アイテムを渡す|아이템 지급|Voorwerp geven
`)
add(`
Expected a JSON UI document of at most 8 MiB.|Usa un documento JSON UI de hasta 8 MiB.|Use um documento JSON UI de até 8 MiB.
Unclosed comment|Comentario sin cerrar|Comentário não encerrado
Unclosed string|Falta una comilla de cierre|Falta a aspa de fechamento
Invalid JSON value|Valor JSON no válido|Valor JSON inválido
Document exceeds visual editing limits|El documento supera los límites de edición visual|O documento excede os limites da edição visual
Expected a quoted key|Se esperaba una clave entre comillas|Era esperada uma chave entre aspas
Duplicate property|Propiedad duplicada|Propriedade duplicada
Expected a colon|Faltan los dos puntos|Faltam dois pontos
Expected a comma|Falta una coma|Falta uma vírgula
Expected one JSON UI object|Se esperaba un único objeto JSON UI|Era esperado um único objeto JSON UI
Cannot preserve the edited JSON safely.|No se puede conservar el JSON editado de forma segura.|Não foi possível preservar a edição do JSON com segurança.
A JSON UI file needs a namespace.|El archivo JSON UI necesita un espacio de nombres.|O arquivo JSON UI precisa de um espaço de nomes.
Use a unique element identifier.|Usa un identificador de elemento único.|Use um identificador de elemento exclusivo.
Check the alternative controls with this name.|Revisa los controles alternativos con este nombre.|Verifique os controles alternativos com este nome.
Two controls in the same container have this name.|Dos controles del mismo contenedor tienen este nombre.|Dois controles no mesmo contêiner têm este nome.
The parent chain loops or is too deep.|Hay un ciclo o demasiados niveles de elementos padre.|Há um ciclo ou níveis demais de elementos pai.
Choose an existing parent.|Elige un elemento padre existente.|Escolha um elemento pai existente.
Check the first pixel, frame count, step and playback speed.|Revisa el píxel inicial, el número de fotogramas, el paso y la velocidad de reproducción.|Revise o pixel inicial, a quantidade de quadros, o passo e a velocidade de reprodução.
Choose an alpha, offset or size transition.|Elige una transición de opacidad, desplazamiento o tamaño.|Escolha uma transição de opacidade, deslocamento ou tamanho.
Use 1–32 repetitions, a non-negative delay and up to 128 steps.|Usa de 1 a 32 repeticiones, un retardo positivo o cero y hasta 128 pasos.|Use de 1 a 32 repetições, atraso positivo ou zero e até 128 etapas.
Check the transition endpoints, easing and duration.|Revisa los extremos, la curva y la duración de la transición.|Revise os extremos, a curva e a duração da transição.
Use a JSON file under RP/ui and at most 4,000 controls.|Usa un archivo JSON dentro de RP/ui con un máximo de 4000 controles.|Use um arquivo JSON em RP/ui com até 4000 controles.
Choose a namespace containing letters, numbers, underscores or dashes.|Usa letras, números, guiones o guiones bajos en el espacio de nombres.|Use letras, números, sublinhados ou hífens no espaço de nomes.
Export a .json file to register this in Minecraft.|Exporta un archivo .json para registrarlo en Minecraft.|Exporte um arquivo .json para registrar no Minecraft.
Use a new file name and mount the panel with a targeted modification.|Usa otro archivo y coloca el panel con una modificación puntual.|Use outro arquivo e inclua o painel com uma alteração pontual.
Add a root control.|Añade un control raíz.|Adicione um controle raiz.
Choose a root in a separate file before attaching it to the HUD.|Elige una raíz en un archivo separado antes de vincularla al HUD.|Escolha uma raiz em um arquivo separado antes de vinculá-la ao HUD.
Use letters, numbers, underscores or dashes for the control name.|Usa letras, números, guiones o guiones bajos en el nombre del control.|Use letras, números, sublinhados ou hífens no nome do controle.
Enter an existing control reference.|Indica una referencia a un control existente.|Indique uma referência a um controle existente.
Another UI file also defines this control.|Otro archivo de interfaz también define este control.|Outro arquivo de interface também define este controle.
Choose a supported JSON UI control.|Elige un control JSON UI compatible.|Escolha um controle JSON UI compatível.
This control uses an advanced definition. Edit its original code.|Este control usa una definición avanzada. Edita su código original.|Este controle usa uma definição avançada. Edite o código original.
This overlay may require a lower-priority pack.|Esta superposición puede requerir un paquete de menor prioridad.|Esta sobreposição pode exigir um pacote de prioridade inferior.
The inherited controls form a loop.|Hay un ciclo de herencia entre controles.|Há um ciclo de herança entre controles.
Check the inherited control in its source file.|Revisa el control heredado en su archivo de origen.|Revise o controle herdado no arquivo original.
Use a Resource Pack texture path.|Usa la ruta de una textura del paquete de recursos.|Use um caminho de textura do pacote de recursos.
Choose one of the nine anchors.|Elige uno de los nueve anclajes.|Escolha uma das nove âncoras.
Enter a non-negative size.|Indica un tamaño positivo o cero.|Informe um tamanho positivo ou zero.
Parent and child sizes may depend on each other.|Los tamaños del elemento padre y del hijo podrían depender uno de otro.|Os tamanhos dos elementos pai e filho podem depender um do outro.
Opacity must be between zero and one.|La opacidad debe estar entre cero y uno.|A opacidade deve estar entre zero e um.
This variable may depend on a parent or a vanilla definition.|Esta variable puede depender de un elemento padre o de una definición de Minecraft.|Esta variável pode depender de um elemento pai ou de uma definição do Minecraft.
Use a list of bindings.|Usa una lista de vínculos.|Use uma lista de vínculos.
Check the binding definition.|Revisa la definición del vínculo.|Revise a definição do vínculo.
Several bindings update the same property.|Varios vínculos actualizan la misma propiedad.|Vários vínculos atualizam a mesma propriedade.
Check that the source matches the receiving property.|Comprueba si el origen es compatible con la propiedad de destino.|Confira se a origem é compatível com a propriedade de destino.
Complete the source and target properties.|Completa las propiedades de origen y destino.|Complete as propriedades de origem e destino.
The source may come from another screen.|El origen podría estar en otra pantalla.|A origem pode estar em outra tela.
Check the circular binding.|Revisa el vínculo circular.|Revise o vínculo circular.
Check the UI definition list before exporting this file.|Revisa la lista de definiciones de interfaz antes de exportar este archivo.|Verifique a lista de definições de interface antes de exportar o arquivo.
Use Code to change an advanced control safely.|Usa Código para modificar de forma segura un control avanzado.|Use Código para editar um controle avançado com segurança.
Animation name collision. Rename the element or edit the existing animation.|El nombre de la animación ya existe. Cambia el nombre del elemento o edita la animación existente.|Esse nome de animação já existe. Renomeie o elemento ou edite a animação existente.
This control has a dynamic child list. Use Code to edit it.|Este control contiene una lista dinámica. Usa Código para editarla.|Este controle tem uma lista dinâmica. Use Código para editá-la.
Open the related JSON UI file before merging|Abre el archivo JSON UI relacionado antes de combinar|Abra o arquivo JSON UI relacionado antes de mesclar
A root control would overwrite a different definition.|El control raíz sobrescribiría otra definición.|O controle raiz substituiria outra definição.
Repair the UI definition list before registering a file.|Corrige la lista de definiciones de interfaz antes de registrar el archivo.|Corrija a lista de definições de interface antes de registrar o arquivo.
Another UI path differs only by letter case.|Otra ruta de interfaz solo se diferencia por mayúsculas y minúsculas.|Outro caminho de interface só difere em maiúsculas e minúsculas.
Check the namespace in hud_screen.json.|Revisa el espacio de nombres de hud_screen.json.|Revise o espaço de nomes em hud_screen.json.
Check the existing HUD root panel.|Revisa el panel raíz actual del HUD.|Revise o painel raiz atual do HUD.
Expected a HUD modification list.|Se esperaba una lista de modificaciones del HUD.|Era esperada uma lista de modificações do HUD.
This HUD instance already links to a different control.|Esta instancia del HUD ya está vinculada a otro control.|Esta instância do HUD já está vinculada a outro controle.
Global variable names start with $.|Los nombres de las variables globales comienzan por $.|Os nomes das variáveis globais começam com $.
`)
add(`
Translation key|Clave de traducción|Chave de tradução|Clé de traduction|Übersetzungsschlüssel|Ключ перевода|翻译键|翻譯鍵|翻訳キー|번역 키|Vertaalsleutel
Information|Información|Informação|Information|Information|Информация|信息|資訊|情報|정보|Informatie
Health|Salud|Vida|Santé|Gesundheit|Здоровье|生命值|生命值|体力|체력|Gezondheid
Quest|Misión|Missão|Quête|Aufgabe|Задание|任务|任務|クエスト|임무|Opdracht
Energy · XP|Energía · XP|Energia · XP|Énergie · XP|Energie · EP|Энергия · опыт|能量 · 经验值|能量 · 經驗值|エネルギー · 経験値|에너지 · 경험치|Energie · XP
Notice|Aviso|Aviso|Annonce|Hinweis|Уведомление|通知|通知|お知らせ|알림|Bericht
Explore the village|Explora la aldea|Explore a vila|Explorez le village|Erkunde das Dorf|Исследуй деревню|探索村庄|探索村莊|村を探索する|마을을 탐험하세요|Verken het dorp
Find the ruined gate|Encuentra la puerta en ruinas|Encontre o portão em ruínas|Trouvez le portail en ruine|Finde das verfallene Tor|Найди разрушенные ворота|找到破损的大门|尋找毀壞的大門|壊れた門を探す|무너진 문을 찾으세요|Zoek de vervallen poort
Texture outside this project. Check whether the game provides it.|La textura está fuera del proyecto. Comprueba si el juego la incluye.|A textura não está no projeto. Confira se o jogo a inclui.|Texture hors du projet. Vérifiez si le jeu la fournit.|Textur außerhalb des Projekts. Prüfe, ob das Spiel sie bereitstellt.|Текстура вне проекта. Проверьте, есть ли она в игре.|纹理不在项目中。请确认游戏是否提供。|材質不在專案中。請確認遊戲是否提供。|プロジェクト外のテクスチャです。ゲーム内にあるか確認してください。|프로젝트 외부의 텍스처입니다. 게임에서 제공하는지 확인하세요.|Textuur buiten dit project. Controleer of het spel deze levert.
`)
add(`
Screen|Pantalla|Tela|Écran|Bildschirm|Экран|屏幕|螢幕|画面|화면|Scherm
Zoom out|Alejar|Afastar|Dézoomer|Verkleinern|Уменьшить|缩小|縮小|縮小|축소|Uitzoomen
Fit|Ajustar vista|Ajustar à tela|Ajuster|Einpassen|Вписать|适应窗口|符合視窗|全体表示|화면 맞춤|Passend
Zoom in|Acercar|Aproximar|Zoomer|Vergrößern|Увеличить|放大|放大|拡大|확대|Inzoomen
Pan|Desplazar|Mover vista|Déplacer|Verschieben|Перемещение|平移|平移|移動|이동|Verschuiven
Align|Alinear|Alinhar|Aligner|Ausrichten|Выровнять|对齐|對齊|整列|정렬|Uitlijnen
Multiple|Varios|Vários|Plusieurs|Mehrere|Несколько|多个|多個|複数|여러 개|Meerdere
Simulation|Simulación|Simulação|Simulation|Simulation|Моделирование|模拟|模擬|シミュレーション|시뮬레이션|Simulatie
Locate|Localizar|Localizar|Localiser|Finden|Найти|定位|定位|場所を表示|찾기|Zoeken
Pause|Pausar|Pausar|Pause|Pause|Пауза|暂停|暫停|一時停止|일시정지|Pauzeren
Time|Tiempo|Tempo|Temps|Zeit|Время|时间|時間|時間|시간|Tijd
Stop|Detener|Parar|Arrêter|Stoppen|Остановить|停止|停止|停止|정지|Stoppen
Menu|Menú|Menu|Menu|Menü|Меню|菜单|選單|メニュー|메뉴|Menu
Revert|Revertir|Reverter|Rétablir|Zurücksetzen|Вернуть|还原|還原|元に戻す|되돌리기|Terugzetten
Interface|Interfaz|Interface|Interface|Oberfläche|Интерфейс|界面|介面|インターフェース|인터페이스|Interface
Save private template|Guardar plantilla privada|Salvar modelo privado|Enregistrer le modèle privé|Private Vorlage speichern|Сохранить личный шаблон|保存私有模板|儲存私人範本|個人用テンプレートを保存|개인 템플릿 저장|Privésjabloon opslaan
Saved|Guardado|Salvo|Enregistré|Gespeichert|Сохранено|已保存|已儲存|保存済み|저장됨|Opgeslagen
Export template|Exportar plantilla|Exportar modelo|Exporter le modèle|Vorlage exportieren|Экспорт шаблона|导出模板|匯出範本|テンプレートを出力|템플릿 내보내기|Sjabloon exporteren
Export code|Exportar código|Exportar código|Exporter le code|Code exportieren|Экспорт кода|导出代码|匯出程式碼|コードを出力|코드 내보내기|Code exporteren
Share a template|Compartir una plantilla|Compartilhar modelo|Partager un modèle|Vorlage teilen|Поделиться шаблоном|共享模板|分享範本|テンプレートを共有|템플릿 공유|Sjabloon delen
Open source file|Abrir archivo de origen|Abrir arquivo de origem|Ouvrir la source|Quelldatei öffnen|Открыть исходный файл|打开源文件|開啟原始檔|元のファイルを開く|원본 파일 열기|Bronbestand openen
Discard code changes|Descartar cambios de código|Descartar alterações no código|Annuler les changements de code|Codeänderungen verwerfen|Отменить изменения кода|放弃代码更改|捨棄程式碼變更|コード変更を破棄|코드 변경 취소|Codewijzigingen verwerpen
Project changed|El proyecto cambió|O projeto mudou|Projet modifié|Projekt geändert|Проект изменён|项目已更改|專案已變更|プロジェクト変更あり|프로젝트 변경됨|Project gewijzigd
Review changes|Revisar cambios|Revisar alterações|Vérifier les changements|Änderungen prüfen|Проверить изменения|检查更改|檢查變更|変更を確認|변경 검토|Wijzigingen controleren
Before|Antes|Antes|Avant|Vorher|До|之前|之前|変更前|이전|Voor
After|Después|Depois|Après|Nachher|После|之后|之後|変更後|이후|Na
Back up and save|Crear copia y guardar|Fazer backup e salvar|Sauvegarder et enregistrer|Sichern und speichern|Создать копию и сохранить|备份并保存|備份並儲存|バックアップして保存|백업 후 저장|Kopie maken en opslaan
error|Error|Erro|Erreur|Fehler|Ошибка|错误|錯誤|エラー|오류|Fout
warning|Advertencia|Aviso|Avertissement|Warnung|Предупреждение|警告|警告|警告|경고|Waarschuwing
info|Información|Informação|Information|Hinweis|Сведения|信息|資訊|情報|정보|Informatie
`)
const aliases=new Map(Object.entries({
 label:'Label',image:'Image',panel:'Panel',stack_panel:'Stack panel',grid:'Grid',button:'Button',toggle:'Toggle',slider:'Slider',input_panel:'Input panel',
 edit_box:'Text field',textField:'Text field',dropdown:'Dropdown',header:'Header',divider:'Divider',spacer:'Spacer',closeButton:'Close button',multiButtonRow:'Button row',
 message:'Send message',bar:'Action bar',close:'Close',buy:'Buy',give:'Give item',sound:'Play sound',function:'Function',set:'Set value',open:'Open interface',score:'Score',
 show:'Show',hide:'Hide',enable:'Enable',disable:'Disable',text:'Text',visible:'Visible',enabled:'Enabled',none:'None',hud:'HUD',value:'Value',
 alpha:'Opacity',offset:'Offset',size:'Size',delay:'Delay',repeat:'Repeat',from:'From',to:'To',step:'Step',
 min:'Minimum',max:'Maximum',prefix:'Prefix',suffix:'Suffix',left:'Left',right:'Right',top:'Top',bottom:'Bottom',centerX:'Center horizontally',centerY:'Center vertically',
 distributeX:'Distribute horizontally',distributeY:'Distribute vertically',vertical:'Vertical',horizontal:'Horizontal',flip_book:'Flipbook',
 eq:'=',ne:'≠',gte:'≥',lte:'≤',gt:'>',lt:'<',not:'Not',and:'And',or:'Or',add:'+',sub:'−',mul:'×',div:'÷',concat:'Join text'
}))
function text(value,language) {
 if (typeof value!=='string') return value
 const locale=globalThis.BridgeLocale, key=value.trim()
 const lang=typeof language==='string'?language:(locale?.code||'en')
 const details=/^(.+?) (\(\d+:\d+\))$/.exec(key)
 if(details && terms.has(details[1])) return value.replace(details[1],()=>text(details[1],lang))
 for(const name of ['Duplicate property','Open the related JSON UI file before merging'])
  if (key.startsWith(name+' ')) return value.replace(name,()=>text(name,lang))
 const label=aliases.get(key)||key, cells=terms.get(label)
 const translated=cells?.[columns.indexOf(lang)] || (lang==='zh-TW' && cells?.[6])
 if (translated) return value.replace(key,()=>translated)
 if (label!==key) return value.replace(key,()=>label)
 return lang===locale?.code ? locale?.text?.(value) ?? value : value
}
text.add=add
globalThis.SBUIStrings=text
})()
