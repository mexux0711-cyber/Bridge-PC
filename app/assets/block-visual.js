// Superior Bridge · IMe and hirxs · GPL-3.0
// The workshop owns the card, review, event shortcuts, commit and undo.
(() => {
'use strict';
const locales='en es pt fr de ru zh zh-TW ja ko nl'.split(' ');
const words=new Map();
function add(lines){
 for(const row of lines.trim().split('\n')){
  const columns=row.split('|');
  if(columns.length!==locales.length)throw Error(columns[0]);
  words.set(columns[0],columns);
 }
}
add(`
Simple|Sencillo|Simples|Simple|Einfach|Простой|简单|簡單|簡易|간단히|Eenvoudig
Advanced|Avanzado|Avançado|Avancé|Erweitert|Расширенный|高级|進階|詳細|고급|Geavanceerd
Check settings|Revisa los ajustes|Confira as opções|Vérifiez les réglages|Einstellungen prüfen|Проверьте настройки|检查设置|檢查設定|設定を確認|설정 확인|Controleer de instellingen
Base texture|Textura base|Textura base|Texture de base|Grundtextur|Базовая текстура|基础纹理|基礎材質|基本テクスチャ|기본 텍스처|Basistextuur
Opacity|Opacidad|Opacidade|Opacité|Deckkraft|Непрозрачность|不透明度|不透明度|不透明度|불투명도|Dekking
Reset|Restablecer|Redefinir|Réinitialiser|Zurücksetzen|Сбросить|重置|重設|リセット|초기화|Herstellen
Remove|Quitar|Remover|Retirer|Entfernen|Убрать|移除|移除|取り除く|제거|Verwijderen
Zoom|Zoom|Zoom|Zoom|Zoom|Масштаб|缩放|縮放|ズーム|확대/축소|Zoom
Background|Fondo|Fundo|Arrière-plan|Hintergrund|Фон|背景|背景|背景|배경|Achtergrond
View settings|Ajustes de vista|Ajustes da vista|Options de vue|Ansicht einstellen|Настройки вида|视图设置|檢視設定|表示設定|보기 설정|Weergave
Drag to rotate. Tap a face to edit.|Arrastra para girar. Toca una cara para editarla.|Arraste para girar. Toque numa face para editar.|Glissez pour tourner. Touchez une face à modifier.|Zum Drehen ziehen. Zum Bearbeiten Fläche antippen.|Перетащите для поворота. Нажмите на грань для правки.|拖动旋转，点按表面编辑。|拖曳旋轉，點選表面編輯。|ドラッグで回転、面をタップして編集。|끌어서 회전하고 면을 눌러 편집하세요.|Sleep om te draaien. Tik op een vlak om te bewerken.
Approximate lighting, UVs and transparency. Cubes only. No scripts or animation.|Luz, UV y transparencia aproximadas. Solo cubos, sin scripts ni animación.|Luz, UV e transparência aproximadas. Só cubos, sem scripts ou animação.|Éclairage, UV et transparence approximatifs. Cubes seuls, sans scripts ni animation.|Licht, UV und Transparenz sind angenähert. Nur Quader, keine Skripte oder Animationen.|Свет, UV и прозрачность приблизительны. Только кубы без скриптов и анимации.|光照、UV 和透明度为近似效果。仅支持立方体，不含脚本或动画。|光照、UV 和透明度為近似效果。僅支援立方體，不含指令碼或動畫。|照明・UV・透明度は概算です。直方体のみで、スクリプトやアニメーションは未対応です。|조명, UV, 투명도는 근사치입니다. 큐브만 표시하며 스크립트와 애니메이션은 제외됩니다.|Licht, UV en transparantie zijn benaderingen. Alleen kubussen, zonder scripts en animatie.
Colors stand in for missing images.|Los colores representan texturas sin imagen local.|Cores representam texturas sem imagem local.|Les couleurs remplacent les images absentes.|Farben ersetzen fehlende Bilder.|Цвета заменяют отсутствующие изображения.|用颜色表示缺少的图片。|以顏色表示缺少的圖片。|画像のない部分は色で表示します。|이미지가 없으면 색으로 표시합니다.|Kleuren vervangen ontbrekende afbeeldingen.
Preview incomplete|Vista previa parcial|Prévia parcial|Aperçu partiel|Unvollständige Vorschau|Неполный просмотр|预览不完整|預覽不完整|一部のみ表示|일부만 미리 보기|Onvolledig voorbeeld
Model unavailable|Modelo no disponible|Modelo indisponível|Modèle indisponible|Modell nicht verfügbar|Модель недоступна|模型不可用|模型無法使用|モデルを表示できません|모델 사용 불가|Model niet beschikbaar
Lighting|Iluminación|Iluminação|Éclairage|Beleuchtung|Освещение|光照|光照|照明|조명|Belichting
Day|Día|Dia|Jour|Tag|День|白天|白天|昼|낮|Dag
Dusk|Atardecer|Entardecer|Crépuscule|Dämmerung|Сумерки|黄昏|黃昏|夕方|저녁|Schemer
Night|Noche|Noite|Nuit|Nacht|Ночь|夜晚|夜晚|夜|밤|Nacht
Face|Cara|Face|Face|Fläche|Грань|面|面|面|면|Vlak
All faces|Todas las caras|Todas as faces|Toutes les faces|Alle Flächen|Все грани|所有面|所有面|すべての面|모든 면|Alle vlakken
north|Norte|Norte|Nord|Norden|Север|北|北|北|북쪽|Noord
south|Sur|Sul|Sud|Süden|Юг|南|南|南|남쪽|Zuid
west|Oeste|Oeste|Ouest|Westen|Запад|西|西|西|서쪽|West
east|Este|Leste|Est|Osten|Восток|东|東|東|동쪽|Oost
up|Arriba|Cima|Dessus|Oben|Верх|上|上|上|위|Boven
down|Abajo|Baixo|Dessous|Unten|Низ|下|下|下|아래|Onder
Sound|Sonido|Som|Son|Klang|Звук|声音|聲音|音|소리|Geluid
stone|Piedra|Pedra|Pierre|Stein|Камень|石头|石頭|石|돌|Steen
wood|Madera|Madeira|Bois|Holz|Дерево|木头|木頭|木|나무|Hout
metal|Metal|Metal|Métal|Metall|Металл|金属|金屬|金属|금속|Metaal
glass|Vidrio|Vidro|Verre|Glas|Стекло|玻璃|玻璃|ガラス|유리|Glas
grass|Hierba|Grama|Herbe|Gras|Трава|草|草|草|잔디|Gras
sand|Arena|Areia|Sable|Sand|Песок|沙子|沙子|砂|모래|Zand
gravel|Grava|Cascalho|Gravier|Kies|Гравий|砂砾|礫石|砂利|자갈|Grind
cloth|Tela|Tecido|Tissu|Stoff|Ткань|布|布|布|천|Stof
snow|Nieve|Neve|Neige|Schnee|Снег|雪|雪|雪|눈|Sneeuw
construction|Construcción|Construção|Construction|Bauen|Строительство|建筑|建築|建築|건축|Bouwen
nature|Naturaleza|Natureza|Nature|Natur|Природа|自然|自然|自然|자연|Natuur
items|Objetos|Itens|Objets|Gegenstände|Предметы|物品|物品|アイテム|아이템|Voorwerpen
equipment|Equipo|Equipamento|Équipement|Ausrüstung|Снаряжение|装备|裝備|装備|장비|Uitrusting
none|Oculto|Oculto|Masqué|Verborgen|Скрыто|隐藏|隱藏|非表示|숨김|Verborgen
Geometry|Geometría|Geometria|Géométrie|Geometrie|Геометрия|几何体|幾何體|ジオメトリ|지오메트리|Geometrie
Full cube|Cubo completo|Cubo inteiro|Cube plein|Voller Würfel|Целый куб|完整立方体|完整立方體|立方体|전체 큐브|Volledige kubus
Transparency|Transparencia|Transparência|Transparence|Transparenz|Прозрачность|透明度|透明度|透明度|투명도|Transparantie
opaque|Opaco|Opaco|Opaque|Undurchsichtig|Непрозрачный|不透明|不透明|不透明|불투명|Ondoorzichtig
alpha_test|Recortes|Recortes|Découpes|Ausschnitte|Вырезы|镂空|鏤空|切り抜き|잘라내기|Uitsparingen
blend|Translúcido|Translúcido|Translucide|Durchscheinend|Полупрозрачный|半透明|半透明|半透明|반투명|Doorschijnend
double_sided|Doble cara|Duas faces|Double face|Beidseitig|Двусторонний|双面|雙面|両面|양면|Dubbelzijdig
Blast resistance|Resistencia a explosiones|Resistência a explosões|Résistance aux explosions|Explosionswiderstand|Взрывоустойчивость|爆炸抗性|爆炸抗性|爆発耐性|폭발 저항|Explosiebestendigheid
Preferred tool|Herramienta recomendada|Ferramenta indicada|Outil conseillé|Empfohlenes Werkzeug|Рекомендуемый инструмент|推荐工具|建議工具|推奨ツール|추천 도구|Aanbevolen gereedschap
pickaxe|Pico|Picareta|Pioche|Spitzhacke|Кирка|镐|鎬|ツルハシ|곡괭이|Houweel
axe|Hacha|Machado|Hache|Axt|Топор|斧头|斧頭|斧|도끼|Bijl
shovel|Pala|Pá|Pelle|Schaufel|Лопата|锹|鏟|シャベル|삽|Schop
hoe|Azada|Enxada|Houe|Hacke|Мотыга|锄头|鋤頭|クワ|괭이|Schoffel
Catches fire|Puede arder|Pega fogo|Inflammable|Brennbar|Горючий|可燃|可燃|燃える|불이 붙음|Brandbaar
Materials|Materiales|Materiais|Matériaux|Materialien|Материалы|材质|材質|マテリアル|재질|Materialen
Hidden faces|Caras ocultas|Faces ocultas|Faces cachées|Verdeckte Flächen|Скрытые грани|隐藏面|隱藏面|非表示の面|숨긴 면|Verborgen vlakken
Occlusion shape|Forma de oclusión|Forma de oclusão|Forme d’occlusion|Verdeckungsform|Форма перекрытия|遮挡形状|遮擋形狀|遮蔽形状|차폐 모양|Afschermingsvorm
Requires|Requiere|Requer|Nécessite|Benötigt|Требуется|需要|需要|必要条件|필요|Vereist
Check world experiments|Revisa los experimentos del mundo|Confira os experimentos do mundo|Vérifier les expériences du monde|Weltexperimente prüfen|Проверьте эксперименты мира|检查世界实验设置|檢查世界實驗設定|ワールドの実験設定を確認|월드 실험 설정 확인|Controleer wereldexperimenten
Collision|Colisión|Colisão|Collision|Kollision|Столкновение|碰撞|碰撞|衝突|충돌|Botsing
Selection|Selección|Seleção|Sélection|Auswahl|Выделение|选择|選取|選択|선택|Selectie
Custom|Personalizado|Personalizado|Personnalisé|Benutzerdefiniert|Свой вариант|自定义|自訂|カスタム|사용자 지정|Aangepast
Off|Desactivado|Desativado|Désactivé|Aus|Выкл.|关闭|關閉|オフ|꺼짐|Uit
Position|Posición|Posição|Position|Position|Позиция|位置|位置|位置|위치|Positie
Size|Tamaño|Tamanho|Taille|Größe|Размер|大小|大小|サイズ|크기|Grootte
Rotation|Rotación|Rotação|Rotation|Drehung|Поворот|旋转|旋轉|回転|회전|Rotatie
Face the player when placed|Orientar hacia el jugador al colocar|Virar para o jogador ao colocar|Orienter vers le joueur à la pose|Beim Platzieren zum Spieler ausrichten|При установке повернуть к игроку|放置时面向玩家|放置時面向玩家|設置時にプレイヤーを向く|배치할 때 플레이어를 향함|Bij plaatsing naar speler richten
States|Estados|Estados|États|Zustände|Состояния|状态|狀態|状態|상태|Toestanden
Variants|Variantes|Variantes|Variantes|Varianten|Варианты|变体|變體|バリエーション|변형|Varianten
Values|Valores|Valores|Valeurs|Werte|Значения|值|值|値|값|Waarden
Separate values with commas.|Separa los valores con comas.|Separe os valores com vírgulas.|Séparez les valeurs par des virgules.|Werte mit Kommas trennen.|Разделяйте значения запятыми.|用逗号分隔各值。|用逗號分隔各值。|値をコンマで区切ります。|쉼표로 값을 구분하세요.|Scheid waarden met komma’s.
Light blocked|Luz bloqueada|Luz bloqueada|Lumière bloquée|Blockiertes Licht|Задержка света|遮光|遮光|遮光量|차단하는 빛|Geblokkeerd licht
Conducts redstone power|Conduce energía de redstone|Conduz energia de redstone|Conduit le signal de redstone|Leitet Redstone-Strom|Проводит сигнал красного камня|传导红石信号|傳導紅石訊號|レッドストーン信号を伝導|레드스톤 신호 전달|Geleidt redstone
Wire can step down|El cable puede bajar|O fio pode descer|Le fil peut descendre|Leitung kann absteigen|Провод может спускаться|线路可向下连接|線路可向下連接|下方向の配線を許可|아래로 배선 가능|Draad kan omlaag
Mining speed|Velocidad de minería|Velocidade de mineração|Vitesse de minage|Abbaugeschwindigkeit|Скорость добычи|挖掘速度|挖掘速度|採掘速度|채굴 속도|Mijnsnelheid
Tags|Etiquetas|Etiquetas|Étiquettes|Tags|Метки|标签|標籤|タグ|태그|Labels
Components|Componentes|Componentes|Composants|Komponenten|Компоненты|组件|元件|コンポーネント|구성 요소|Onderdelen
Custom components|Componentes personalizados|Componentes personalizados|Composants personnalisés|Benutzerdefinierte Komponenten|Свои компоненты|自定义组件|自訂元件|カスタムコンポーネント|사용자 지정 구성 요소|Aangepaste onderdelen
Find a block registration|Buscar un registro de bloque|Buscar registro de bloco|Chercher un enregistrement de bloc|Blockregistrierung suchen|Найти регистрацию блока|搜索方块注册|搜尋方塊註冊|ブロックの登録を検索|블록 등록 검색|Blokregistratie zoeken
Review registration|Revisar registro|Revisar registro|Vérifier l’enregistrement|Registrierung prüfen|Проверить регистрацию|检查注册|檢查註冊|登録を確認|등록 검토|Registratie controleren
Stored in the block file|Guardado en el archivo del bloque|Salvo no arquivo do bloco|Dans le fichier du bloc|In der Blockdatei gespeichert|В файле блока|保存在方块文件中|儲存在方塊檔案中|ブロックのファイルに保存済み|블록 파일에 저장됨|Opgeslagen in blokbestand
My block is missing|Mi bloque no aparece|Meu bloco não aparece|Mon bloc n’apparaît pas|Mein Block fehlt|Блок не виден|方块未出现|方塊未出現|ブロックが表示されない|블록이 보이지 않음|Mijn blok ontbreekt
Register these IDs in your script.|Registra estos ID en tu script.|Registre estes IDs no script.|Enregistrez ces ID dans votre script.|Diese IDs im Skript registrieren.|Зарегистрируйте эти ID в скрипте.|请在脚本中注册这些 ID。|請在指令碼中註冊這些 ID。|スクリプトでこれらの ID を登録してください。|스크립트에 이 ID를 등록하세요.|Registreer deze ID’s in je script.
Shadow intensity|Intensidad de las sombras|Intensidade das sombras|Intensité des ombres|Schattenstärke|Интенсивность теней|阴影强度|陰影強度|影の強さ|그림자 강도|Schaduwsterkte
Darker sides|Oscurecer los laterales|Escurecer as laterais|Assombrir les côtés|Seiten abdunkeln|Затемнить боковые грани|侧面变暗|側面變暗|側面を暗くする|측면 어둡게|Zijkanten verduisteren
`);
add(`
Use a PNG with transparent pixels or erase part of your drawing.|Usa un PNG con píxeles transparentes o borra parte del dibujo.|Use um PNG com transparência ou apague parte do desenho.|Utilisez un PNG transparent ou gommez une partie du dessin.|Ein PNG mit Transparenz verwenden oder Teile der Zeichnung löschen.|Используйте прозрачный PNG или сотрите часть рисунка.|请使用有透明像素的 PNG 或擦除部分绘图。|請使用有透明像素的 PNG 或擦除部分圖案。|透過 PNG を使うか、絵の一部を消してください。|투명 PNG를 사용하거나 그림의 일부를 지우세요.|Gebruik een transparante PNG of gum een deel van de tekening uit.
Higher values take longer to mine or resist stronger blasts.|Con valores altos tardarás más en romperlo o resistirá explosiones más fuertes.|Valores altos aumentam o tempo para quebrar ou a resistência a explosões.|Des valeurs élevées augmentent le temps de minage ou la résistance aux explosions.|Höhere Werte verlängern den Abbau oder erhöhen die Explosionsfestigkeit.|Большие значения замедляют добычу или повышают взрывоустойчивость.|值越高，开采越慢或抗爆性越强。|值越高，開採越慢或抗爆性越強。|値が大きいほど採掘に時間がかかり、爆発にも強くなります。|값이 높으면 채굴 시간이 길어지거나 폭발 저항이 커집니다.|Hogere waarden verlengen de mijntijd of verhogen de explosiebestendigheid.
Collision stops movement. Selection sets where you can aim.|La colisión impide pasar. La selección indica dónde puedes apuntar.|A colisão impede a passagem. A seleção indica onde mirar.|La collision bloque le passage. La sélection fixe la zone à viser.|Kollision blockiert Bewegung. Die Auswahl bestimmt die Zielfläche.|Столкновение мешает проходу. Выделение задаёт область прицеливания.|碰撞阻止移动，选择框决定可瞄准区域。|碰撞阻止移動，選取框決定可瞄準區域。|衝突で移動を止め、選択で狙える範囲を決めます。|충돌은 이동을 막고 선택은 조준 영역을 정합니다.|Botsing blokkeert beweging. Selectie bepaalt waar je op kunt richten.
Choose a state value to change the texture, light or rotation.|Elige el valor de un estado para cambiar la textura, la luz o la rotación.|Escolha um estado para alterar textura, luz ou rotação.|Choisissez un état pour modifier la texture, la lumière ou la rotation.|Wähle einen Zustand für Textur, Licht oder Drehung.|Выберите состояние для изменения текстуры, света или поворота.|选择状态值以改变纹理、光照或旋转。|選擇狀態值以改變材質、光照或旋轉。|状態の値でテクスチャ、明るさ、回転を変えます。|상태 값에 따라 텍스처, 조명, 회전을 변경합니다.|Kies een toestand om textuur, licht of draaiing te veranderen.
The selected face overrides the base texture.|La cara seleccionada sustituye la textura base.|A face selecionada substitui a textura base.|La face choisie remplace la texture de base.|Die gewählte Fläche überschreibt die Grundtextur.|Выбранная грань заменяет базовую текстуру.|所选面的纹理会覆盖基础纹理。|所選面的材質會覆蓋基礎材質。|選んだ面では基本テクスチャを上書きします。|선택한 면은 기본 텍스처를 덮어씁니다.|Het gekozen vlak overschrijft de basistextuur.
`);
add(`
On placement|Al colocar|Ao colocar|À la pose|Beim Platzieren|При установке|放置时|放置時|設置時|배치할 때|Bij plaatsing
Orientation|Orientación|Orientação|Orientation|Ausrichtung|Ориентация|朝向|朝向|向き|방향|Oriëntatie
Fixed orientation|Orientación fija|Orientação fixa|Orientation fixe|Feste Ausrichtung|Фиксированное направление|固定朝向|固定朝向|固定方向|방향 고정|Vaste oriëntatie
4 directions|4 direcciones|4 direções|4 directions|4 Richtungen|4 направления|4 个方向|4 個方向|4 方向|4방향|4 richtingen
16 directions|16 direcciones|16 direções|16 directions|16 Richtungen|16 направлений|16 个方向|16 個方向|16 方向|16방향|16 richtingen
Rotate the model|Girar el modelo|Girar o modelo|Tourner le modèle|Modell drehen|Поворачивать модель|旋转模型|旋轉模型|モデルを回転|모델 회전|Model draaien
Top or bottom half|Mitad superior o inferior|Metade superior ou inferior|Moitié haute ou basse|Obere oder untere Hälfte|Верхняя или нижняя половина|上半或下半|上半或下半|上半分または下半分|위쪽 또는 아래쪽 절반|Bovenste of onderste helft
Placement face|Cara de colocación|Face de colocação|Face de pose|Platzierungsfläche|Грань установки|放置面|放置面|設置面|배치 면|Plaatsingsvlak
Player offset|Desfase respecto al jugador|Desvio do jogador|Décalage par rapport au joueur|Versatz zum Spieler|Смещение относительно игрока|相对玩家偏移|相對玩家偏移|プレイヤーからの角度差|플레이어 기준 오프셋|Afwijking t.o.v. speler
Model already in use. Keep the original or create a separate copy.|El modelo está en uso. Conserva el original o crea una copia independiente.|Modelo em uso. Mantenha o original ou crie uma cópia separada.|Modèle déjà utilisé. Gardez l’original ou créez une copie distincte.|Modell bereits in Verwendung. Original behalten oder eine separate Kopie erstellen.|Модель уже используется. Сохраните оригинал или создайте отдельную копию.|模型已被使用。保留原件或创建独立副本。|模型已在使用。保留原件或建立獨立副本。|モデルは使用中です。元のモデルを残すか、別のコピーを作成してください。|사용 중인 모델입니다. 원본을 유지하거나 별도의 사본을 만드세요.|Model al in gebruik. Behoud het origineel of maak een aparte kopie.
Create separate model|Crear modelo independiente|Criar modelo separado|Créer un modèle distinct|Separates Modell erstellen|Создать отдельную модель|创建独立模型|建立獨立模型|別のモデルを作成|별도 모델 만들기|Apart model maken
Create sample slab|Crear losa de ejemplo|Criar laje de exemplo|Créer une dalle exemple|Beispielstufe erstellen|Создать пример плиты|创建示例台阶|建立範例半磚|サンプルのハーフブロックを作成|예시 반 블록 만들기|Voorbeeldplaat maken
Restore previous model|Restaurar modelo anterior|Restaurar modelo anterior|Rétablir le modèle précédent|Vorheriges Modell wiederherstellen|Восстановить прежнюю модель|还原之前的模型|還原先前模型|以前のモデルに戻す|이전 모델 복원|Vorig model herstellen
Raise the top variant by 8 units|Subir la variante superior 8 unidades|Elevar a variante superior 8 unidades|Relever la variante haute de 8 unités|Obere Variante um 8 Einheiten anheben|Поднять верхний вариант на 8 единиц|将上半变体升高 8 单位|將上半變體升高 8 單位|上のバリエーションを 8 単位上げる|위쪽 변형을 8단위 올리기|Bovenste variant 8 eenheden verhogen
Preview only|Solo vista previa|Só prévia|Aperçu uniquement|Nur Vorschau|Только просмотр|仅预览|僅預覽|プレビューのみ|미리 보기만|Alleen voorbeeld
bottom|Inferior|Inferior|Bas|Unten|Нижняя|下半|下半|下半分|아래쪽|Onder
top|Superior|Superior|Haut|Oben|Верхняя|上半|上半|上半分|위쪽|Boven
Uses this state|Usa este estado|Usa este estado|Utilise cet état|Verwendet diesen Zustand|Использует это состояние|使用此状态|使用此狀態|この状態を使用|이 상태 사용|Gebruikt deze toestand
Apply|Aplicar|Aplicar|Appliquer|Anwenden|Применить|应用|套用|適用|적용|Toepassen
Cancel|Cancelar|Cancelar|Annuler|Abbrechen|Отмена|取消|取消|キャンセル|취소|Annuleren
Undo placement|Deshacer cambio de colocación|Desfazer alteração de colocação|Annuler la modification de pose|Platzierungsänderung rückgängig machen|Отменить изменение установки|撤销放置更改|復原放置變更|設置の変更を元に戻す|배치 변경 취소|Plaatsingswijziging ongedaan maken
The player sets the direction. Turn off rotation to use the state for logic only.|El jugador determina la dirección. Desactiva el giro para usar el estado solo en la lógica.|O jogador define a direção. Desative o giro para usar o estado só na lógica.|Le joueur détermine la direction. Désactivez la rotation pour utiliser cet état uniquement pour la logique.|Der Spieler bestimmt die Richtung. Ohne Drehung dient der Zustand nur der Logik.|Игрок задаёт направление. Отключите поворот, чтобы использовать состояние только для логики.|朝向由玩家决定。关闭旋转可仅将状态用于逻辑。|朝向由玩家決定。關閉旋轉可僅將狀態用於邏輯。|向きはプレイヤーが決めます。状態をロジックだけに使うには回転をオフにします。|플레이어가 방향을 정합니다. 논리에만 상태를 쓰려면 회전을 끄세요.|De speler bepaalt de richting. Schakel draaien uit om de toestand alleen voor logica te gebruiken.
Where you tap sets the half. Choose variants to change the light or texture.|El punto donde toques determina la mitad. Usa variantes para cambiar la luz o la textura.|O ponto tocado define a metade. Use variantes para mudar a luz ou a textura.|Le point touché détermine la moitié. Utilisez les variantes pour modifier la lumière ou la texture.|Der Berührungspunkt bestimmt die Hälfte. Varianten ändern Licht oder Textur.|Место нажатия задаёт половину. Варианты меняют свет или текстуру.|点击位置决定上下半。用变体改变亮度或纹理。|點選位置決定上下半。用變體改變亮度或材質。|タップ位置で上下が決まります。バリエーションで明るさやテクスチャを変えましょう。|누른 위치로 위아래가 정해집니다. 변형으로 조명이나 텍스처를 바꾸세요.|Waar je tikt bepaalt de helft. Gebruik varianten om licht of textuur aan te passen.
The slab uses a new model and two boxes, all 8 units high. The top variant moves all three up together.|La losa usa un modelo nuevo y dos cajas de 8 unidades de alto. La variante superior sube los tres a la vez.|A laje usa um novo modelo e duas caixas de 8 unidades de altura. A variante superior eleva os três juntos.|La dalle utilise un nouveau modèle et deux boîtes de 8 unités de haut. La variante haute soulève les trois ensemble.|Neues Modell und beide Boxen sind 8 Einheiten hoch. Die obere Variante hebt alle drei zusammen an.|Новая модель плиты и обе рамки имеют высоту 8. Верхний вариант поднимает все три вместе.|新模型和两个框均高 8 单位。上半变体会将三者一起抬高。|新模型和兩個框均高 8 單位。上半變體會將三者一起抬高。|新しいモデルと 2 つの枠の高さは 8 です。上のバリエーションは 3 つを一緒に上げます。|새 모델과 두 상자의 높이는 8입니다. 위쪽 변형은 셋을 함께 올립니다.|Het nieuwe model en beide vakken zijn 8 eenheden hoog. De bovenste variant tilt alle drie tegelijk op.
Keep both boxes and the model within the bottom 8 units before raising them.|Antes de subirlos, ajusta las dos cajas y el modelo a las 8 unidades inferiores.|Ajuste as duas caixas e o modelo às 8 unidades inferiores antes de elevá-los.|Avant de les relever, placez les deux boîtes et le modèle dans les 8 unités du bas.|Beide Boxen und das Modell müssen vor dem Anheben in die unteren 8 Einheiten passen.|Перед подъёмом разместите обе рамки и модель в нижних 8 единицах.|抬高前请将两个框和模型限制在底部 8 单位内。|抬高前請將兩個框和模型限制在底部 8 單位內。|上げる前にモデルと両方の枠を下 8 単位に収めてください。|올리기 전에 모델과 두 상자를 아래쪽 8단위 안에 맞추세요.|Houd beide vakken en het model vóór het verhogen binnen de onderste 8 eenheden.
The model turns. Its boxes stay aligned with the grid.|El modelo gira. Sus cajas se mantienen alineadas con la cuadrícula.|O modelo gira. As caixas ficam alinhadas à grade.|Le modèle tourne. Les boîtes restent alignées sur la grille.|Das Modell dreht sich. Die Boxen bleiben am Raster ausgerichtet.|Модель поворачивается, а рамки остаются на сетке.|模型会旋转，框仍与网格对齐。|模型會旋轉，框仍與格線對齊。|モデルは回転します。枠はグリッドに沿ったままです。|모델은 회전하고 상자는 격자와 정렬된 채로 유지됩니다.|Het model draait. De vakken blijven uitgelijnd op het raster.
`);
const text=(key,lang=globalThis.BridgeLocale?.code)=>words.get(key)?.[locales.indexOf(lang)]||key;
const tr=globalThis.BridgeLocale?.text||(s=>s);
const B=BedrockBasics.block;
const css=[
 'dialog.block-dialog{width:min(100vw,1040px)}',
 '.block-workbench{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin-top:8px}',
 '.block-workbench :is(section,aside,div,label,select){min-width:0}',
 '.block-workbench canvas.block-scene{display:block;width:100%;height:clamp(164px,27dvh,310px);touch-action:none;cursor:grab;border-radius:4px;outline-offset:-2px}',
 '.block-scene:active{cursor:grabbing}.block-scene:focus-visible{outline:2px solid var(--focus)}',
 '.block-tools{display:flex;align-items:center;gap:4px;margin:5px 0;flex-wrap:wrap}',
 '.block-tools>button{flex:1;min-width:40px;padding:6px 8px;text-align:center;font-weight:500}',
 '.block-workbench aside>.block-tools>button:nth-child(3){flex:1 0 max-content}',
 '.block-tools>button[aria-pressed=true]{color:var(--active);box-shadow:inset 0 -2px var(--primary)}',
 '.block-workbench summary{font-weight:500}.block-workbench details{margin:0;padding:0;border-top:1px solid var(--line)}',
 '.block-workbench details[open]{padding-bottom:8px}.block-workbench summary{padding:12px 2px}',
 '.block-workbench .field{margin:8px 0}.block-workbench p{margin:4px 0 8px;font-size:13px}',
 '.block-workbench small{margin-bottom:6px}.block-workbench small:empty{display:none}',
 '.block-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:0 8px}',
 '.block-triple{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}',
 '.block-triple input{padding:5px}.block-workbench .warning{font-size:14px}',
 '.block-entry{padding:4px 8px;border-left:2px solid var(--line);margin-bottom:10px}',
 '.block-technical{font:12px/1.5 monospace;color:var(--muted)}',
 '.block-workbench .block-compact{margin-top:6px;border-top:none}.block-compact>summary{padding:6px 0}',
 '.block-workbench .block-status{color:var(--text);padding:6px 0}',
 '@media(min-width:820px){.block-workbench{grid-template-columns:auto minmax(0,1fr);align-items:start;gap:24px}',
 '.block-workbench>aside{position:sticky;top:0;width:min(39vw,430px);max-width:min(52vw,580px);min-width:280px;max-height:calc(min(100dvh,820px) - 196px);resize:horizontal;overflow:auto;padding-right:6px}',
 '.block-workbench canvas.block-scene{height:clamp(184px,35dvh,340px)}.block-workbench .block-tools{margin-top:0}}',
 '@media(max-height:490px){.block-workbench>aside{position:static;max-height:none}.block-workbench canvas.block-scene{height:180px}}'
].join('\n');
function summary(o){
 const v=o.visual||{};
 return [text(v.category||'construction'),o.format_version||B.legacy,v.render_method||'opaque',
  tr('Luz emitida')+' '+o.light,tr('Tiempo de rotura')+' '+o.seconds+' s'].join(' · ');
}
// Resolve local files only when editing a block. Scenes share decoded bitmaps
// across faces. Texture paths never become URLs or cross the pack boundary.
function inventory(pr,signal){
 const fs=pr.fileSystem,rp=CreationFiles.root(pr,'RP');
 const textures=new Map(),geometry=new Map(),culling=new Set(),shapes=new Set(['minecraft:unit_cube','minecraft:empty']);
 const assets={textures,geometry,culling,shapes,partial:false,load,scan};
 async function load(id){
  const path=textures.get(id);
  if(!path||signal.aborted)return;
  const file=await fs.readFile(path);
  if(file.size>4194304||file.size<33||signal.aborted)return;
  const header=new DataView(await file.slice(0,33).arrayBuffer());
  if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
   header.getUint32(16)>1024||header.getUint32(20)>1024)return;
  return createImageBitmap(file,{imageOrientation:'none'});
 }
 async function scan(){
  if(!rp)return;
  const {parse}=await import('./quality-core.js');
  let total=0,count=0;
  async function read(file){
   if(file.size>2*1024*1024||total+file.size>16*1024*1024){assets.partial=true;return}
   total+=file.size;
   const {doc,errors}=parse(ScriptFiles.decode(await file.arrayBuffer()));
   if(errors.length)assets.partial=true;
   else return doc;
  }
  const atlas=rp+'/textures/terrain_texture.json';
  if(await fs.fileExists(atlas))try{
   const data=await read(await fs.readFile(atlas));
   for(const [id,spec] of Object.entries(data?.texture_data||{})){
    let raw=spec?.textures;
    if(Array.isArray(raw))raw=raw[0];
    if(raw&&typeof raw==='object')raw=raw.path;
    if(typeof raw!=='string'||!raw.startsWith('textures/')||!ScriptFiles.valid(raw))continue;
    const path=rp+'/'+raw.replace(/\.png$/i,'')+'.png';
    textures.set(id,path);
   }
  }catch{assets.partial=true}
  async function walk(dir){
   for(const h of await fs.readdir(dir,{withFileTypes:true})){
    if(signal.aborted)return;
    if(++count>5000||total>16*1024*1024){assets.partial=true;return}
    if(count%48===0)await new Promise(r=>setTimeout(r,0));
    const path=dir+'/'+h.name;
    if(!ScriptFiles.valid(path))continue;
    if(h.kind==='directory'){await walk(path);continue}
    if(!/\.jsonc?$/i.test(h.name))continue;
    try{
     const doc=await read(await h.getFile());
     if(!doc)continue;
     const models=doc['minecraft:geometry'];
     if(Array.isArray(models))for(const g of models){
      const id=g?.description?.identifier;
      if(typeof id==='string'&&id.startsWith('geometry.'))geometry.set(id,g);
     }
     for(const [k,values] of [['minecraft:block_culling_rules',culling],['minecraft:voxel_shape',shapes]]){
      const id=doc[k]?.description?.identifier;
      if(typeof id==='string')values.add(id);
     }
    }catch{assets.partial=true}
   }
  }
  for(const folder of ['models/blocks','block_culling','voxel_shapes']){
   const path=rp+'/'+folder;
   if(!signal.aborted&&await fs.directoryExists(path))await walk(path);
  }
 }
 return assets;
}
function open({main,dialog,pr,o,old,el,button,field,combo,check,status,catalog,autoId,reopen,duplicate}){
 const t=text,F=CreationFiles,v=o.visual??={},version=o.format_version||B.legacy,r=B.rules(version);
 const rp=F.root(pr,'RP'),target=pr.config.get().targetVersion;
 const abort=new AbortController(),assets=inventory(pr,abort.signal);
 dialog.classList.add('block-dialog');
 const host=el(main,'div','','block-workbench'),left=el(host,'aside',''),right=el(host,'section','');
 el(host,'style',css);
 const hint=(p,s)=>el(p,'small',s);
 const technical=(p,k)=>el(p,'small',k,'block-technical');
 const group=(p,title,open=false)=>{
  const d=el(p,'details','');el(d,'summary',title);d.open=open;return d;
 };
 const columns=p=>el(p,'div','','block-columns');
 const tools=p=>el(p,'div','','block-tools');
 const action=(p,label,fn)=>button(p,label,fn,'');
 const values=ids=>ids.map(id=>({id,label:id===''?'—':t(String(id))}));
 const choices=(p,label,ids,value,fn)=>combo(p,label,values(ids),value,fn);
 function num(p,label,x,min,max,step,fn){
  const row=el(p,'label','','field');el(row,'span',label);
  const n=el(row,'input','');n.type='number';n.inputMode=step===1&&min>=0?'numeric':'decimal';n.step=step;n.min=min;n.max=max;
  n.value=x;n.setAttribute('aria-label',label);
  n.oninput=()=>{fn(n.valueAsNumber);redraw()};
  return n;
 }
 function flag(p,label,target,key,initial=false){
  return check(p,label,target[key]??initial,x=>{target[key]=x;redraw()});
 }
 const canvas=el(left,'canvas','','block-scene');canvas.tabIndex=0;canvas.setAttribute('aria-label',t('Drag to rotate. Tap a face to edit.'));
 const bar=tools(left);
 const notices=hint(left,'');
 const faceRow=columns(left),faceFields=el(left,'div',''),statePane=el(left,'div','');
 const camera=group(left,t('View settings'));camera.classList.add('block-compact');
 hint(camera,t('Drag to rotate. Tap a face to edit.')+' · ← ↑ → ↓ · + − · Home');
 hint(camera,t('Approximate lighting, UVs and transparency. Cubes only. No scripts or animation.'));
 const codePanel=group(left,tr('Ver archivos (')+'BP)');codePanel.classList.add('block-compact');
 const code=el(codePanel,'pre','');
 const preview=BlockPreview.open({canvas,o,assets,select:chooseFace,notice(missing,swatches,partial){
  const message=[missing?t('Model unavailable'):'',swatches?t('Colors stand in for missing images.'):'',
   partial||assets.partial?t('Preview incomplete'):''].filter(Boolean).join(' · ');
  if(notices.textContent!==message)notices.textContent=message;
 }});
 action(bar,'−',()=>preview.zoom(.8)).setAttribute('aria-label',t('Zoom')+' −');
 action(bar,'+',()=>preview.zoom(1.25)).setAttribute('aria-label',t('Zoom')+' +');
 action(bar,t('Reset'),preview.reset);
 const bg=action(bar,'◐',()=>bg.setAttribute('aria-pressed',preview.background()));
 bg.setAttribute('aria-label',t('Background'));bg.title=t('Background');
 choices(camera,t('Lighting'),['Day','Dusk','Night'], 'Day',x=>preview.lighting({Day:1,Dusk:.6,Night:.26}[x]));
 const boxes=columns(camera),showBoxes=()=>preview.boxes(collision.checked,selection.checked);
 const collision=check(boxes,'🟧 '+t('Collision'),false,showBoxes);
 const selection=check(boxes,'🟦 '+t('Selection'),false,showBoxes);
 const tabs=tools(right),simple=el(right,'div',''),advanced=el(right,'div','');
 const simpleButton=action(tabs,t('Simple'),()=>setMode(false)),advancedButton=action(tabs,t('Advanced'),()=>setMode(true));
 function setMode(value){
  simple.hidden=value;advanced.hidden=!value;
  simpleButton.setAttribute('aria-pressed',String(!value));advancedButton.setAttribute('aria-pressed',String(value));
 }
 setMode(false);
 const generated=el(simple,'small','','block-status');
 let manual=!!old||!!o.slug&&o.slug!==F.slug(o.name),idInput;
 const name=field(simple,tr('Nombre en el juego'),o.name,x=>{
  o.name=x;if(!manual){o.slug=autoId(x);idInput.value=o.slug}redraw();
 });
 name.placeholder=tr('Ej. ')+tr('Cristal lunar');
 const ids=group(simple,old?tr('Identificador fijo'):tr('Editar identificador (opcional)'));
 const pair=columns(ids);
 const ns=field(pair,tr('Prefijo'),o.namespace,x=>{o.namespace=x;redraw()},48);
 idInput=field(pair,tr('Identificador'),o.slug,x=>{manual=true;o.slug=x;redraw()},48);
 ns.disabled=idInput.disabled=!!old;
 ns.autocapitalize=idInput.autocapitalize='none';
 const basic=columns(simple);
 choices(basic,tr('Categoría'),B.categories,v.category||'construction',x=>{v.category=x;redraw()});
 if(rp)choices(basic,t('Sound'),['',...B.sounds],v.sound||'',x=>{v.sound=x;redraw()});
 const appearance=el(simple,'div','');
 const base=combo(appearance,tr('Apariencia'),B.textures,o.texture,x=>{
  if(B.textures.some(row=>row.id===x)){o.texture=x;delete v.texture}else v.texture=x;
  redraw();
 });
 const shape=columns(simple);
 const model=choices(shape,t('Geometry'),[B.full],v.geometry||B.full,x=>{
  v.geometry=x;
  refreshSlots();redraw();updateShape();
 });
 const render=choices(shape,t('Transparency'),B.methods,v.render_method||'opaque',x=>{
  v.render_method=x;art?.refresh();redraw();
 });
 const alphaHelp=hint(simple,t('Use a PNG with transparent pixels or erase part of your drawing.'));
 const art=rp?MobileArt.render({main:simple,el,button,o,k:'block',redraw}):null;
 const basics=columns(simple);
 num(basics,tr('Luz emitida'),o.light,0,15,1,x=>o.light=x);
 num(basics,tr('Tiempo de rotura')+' (s)',o.seconds,.1,10,.1,x=>o.seconds=x);
 num(basics,t('Blast resistance'),v.explosion??'',0,3600000,'any',x=>Number.isNaN(x)?delete v.explosion:v.explosion=x);
 choices(basics,t('Preferred tool'),['',...B.tools],v.tool||'',x=>{v.tool=x;redraw()});
 hint(simple,t('Higher values take longer to mine or resist stronger blasts.'));
 flag(simple,t('Catches fire'),v,'flammable');
 if(old)button(simple,tr('Duplicar con otro nombre'),duplicate,'flat');
 const versionBar=el(advanced,'div','','block-status');versionBar.textContent='format_version · '+version;
 if(version!==target&&!r.provisional&&SuperiorBedrock.compare(version,target)<0)
  button(advanced,globalThis.SBBlockText?.('adapt')+' · '+target,()=>reopen(B.adapt(o,target)),'flat');
 if(r.provisional)hint(advanced,tr('Este formato es más reciente. Se muestran sugerencias de 1.26.70. Prueba los cambios en Minecraft.'));
 const material=group(advanced,t('Materials'),true);
 technical(material,'minecraft:material_instances');
 const renderAdvanced=combo(material,'render_method',B.methods.map(id=>({id,label:t(id)+' · '+id})),v.render_method||'opaque',x=>{render.value=x;render.onchange()});
 const facePanel=el(material,'div','');
 const geometry=group(advanced,t('Geometry')+' · '+t('Hidden faces'));
 const geoId=field(geometry,'minecraft:geometry',v.geometry||B.full,x=>{v.geometry=x;refreshSlots();updateShape();redraw()},256);
 const cull=field(geometry,t('Hidden faces')+' · culling',v.culling||'',x=>{v.culling=x;updateShape();redraw()},256);
 const cullList=el(geometry,'datalist','');cullList.id='block-culling';cull.setAttribute('list',cullList.id);
 let cullShape;
 if(r.cullingShape){
  cullShape=choices(geometry,t('Occlusion shape')+' · culling_shape',['',...assets.shapes],v.culling_shape||'',x=>{v.culling_shape=x;redraw()});
  hint(geometry,t('Requires')+' · culling + geometry.* · '+t('Check world experiments'));
 }else hint(geometry,'culling_shape · '+t('Requires')+' '+SuperiorBedrock.contract.cullingShape);
 function updateShape(){
  if(cullShape)cullShape.disabled=(!v.culling||!v.geometry||v.geometry===B.full)&&!v.culling_shape;
 }
 updateShape();
 const hit=group(advanced,t('Collision')+' · '+t('Selection'));
 hint(hit,t('Collision stops movement. Selection sets where you can aim.'));
 for(const [key,label] of [['collision','Collision'],['selection','Selection']]){
  const mode=choices(hit,t(label),['Full cube','Off','Custom'],v[key]===false?'Off':typeof v[key]==='object'?'Custom':'Full cube',x=>{
   v[key]=x==='Custom'?{origin:[-8,0,-8],size:[16,16,16]}:x==='Full cube';
   fields();redraw();
  });
  technical(hit,'minecraft:'+key+'_box');
  const area=el(hit,'div','');
  function fields(){
   area.replaceChildren();
   if(mode.value!=='Custom')return;
   for(const prop of ['origin','size']){
    const row=el(area,'div','','block-triple');
    for(const [i,axis] of ['X','Y','Z'].entries()){
     const origin=prop==='origin',min=origin&&i!==1?-8:0;
     num(row,t(origin?'Position':'Size')+' '+axis,v[key][prop][i],min,16+min,'any',x=>v[key][prop][i]=x);
    }
   }
  }
  fields();
 }
 // Keep one set of placement controls visible in both modes. Preview changes
 // live only in currentState and never enter the card or its undo history.
 const orient=group(right,t('On placement'),true);
 right.insertBefore(orient,advanced);
 const placement=(name,input)=>{input.dataset.placement=name;return input};
 const placementGrid=columns(orient);
 placementGrid.style.alignItems='end';
 const mode=placement('orientation',combo(placementGrid,t('Orientation'),
  [0,4,16].map(id=>({id,label:t(id?id+' directions':'Fixed orientation')})),B.orientation(v),
  x=>changePlacement({orientation:Number(x)})));
 const offset=placement('yRotationOffset',choices(placementGrid,t('Player offset')+' (°)',B.angles,
  v.yRotationOffset??180,x=>changePlacement({yRotationOffset:Number(x)})));
 const toggle=(key,label)=>placement(key,check(orient,t(label),false,x=>changePlacement({[key]:x})));
 const visualTurn=toggle('rotateModel','Rotate the model');
 const directionHelp=hint(orient,t('The player sets the direction. Turn off rotation to use the state for logic only.'));
 const boxesHelp=hint(orient,t('The model turns. Its boxes stay aligned with the grid.'));
 const gate=SuperiorBedrock.contract.sixteenWay;
 const requiredVersion=hint(orient,t('Requires')+' · format_version ≥ '+gate+' · min_engine_version ≥ '+gate);
 if(!r.sixteenWay||SuperiorBedrock.compare(target,gate)<0){
  mode.options[2].disabled=true;
  hint(orient,t('16 directions')+' · '+t('Requires')+' '+gate+(r.sixteenWayPreview&&!r.sixteenWay?' · '+t('Check world experiments'):''));
 }
 const half=toggle('verticalHalf','Top or bottom half');
 const halfHelp=hint(orient,t('Where you tap sets the half. Choose variants to change the light or texture.'));
 const raise=toggle('raiseTop','Raise the top variant by 8 units');
 const boxHelp=hint(orient,t('Keep both boxes and the model within the bottom 8 units before raising them.'));
 const placementMore=group(orient,t('Advanced'));
 const blockFace=placement('blockFace',check(placementMore,t('Placement face')+' · minecraft:block_face',!!v.blockFace,
  x=>changePlacement({blockFace:x})));
 const fixedAngle=placement('rotation',choices(placementMore,t('Rotation')+' · Y (°)',B.angles,v.rotation||0,
  x=>changePlacement({rotation:Number(x)})));
 const tech=technical(placementMore,'');
 const slabLabel='The slab uses a new model and two boxes, all 8 units high. The top variant moves all three up together.';
 const slabHelp=hint(orient,t(slabLabel));
 const placementTools=tools(orient);
 const example=placement('slab',action(placementTools,t('Create sample slab'),()=>{
  if(v.slab)return changePlacement({slab:false});
  promptChange(t(slabLabel)+' · '+t('bottom')+' Y 0–8 → '+t('top')+' Y 8–16','confirmSlab',()=>changePlacement({verticalHalf:true,slab:true}));
 }));
 const undoPlacement=placement('undo',action(placementTools,t('Undo placement'),()=>changePlacement(null)));
 const prompt=el(orient,'div','','block-entry');
 prompt.setAttribute('role','status');
 function clearPrompt(){prompt.replaceChildren();prompt.hidden=true}
 function promptChange(message,key,fn){
  clearPrompt();prompt.hidden=false;
  el(prompt,'p',message,'warning');
  const buttons=tools(prompt);
  const cancel=action(buttons,t('Cancel'),()=>{clearPrompt();mode.focus()});
  if(fn)placement(key,action(buttons,t('Apply'),()=>{clearPrompt();fn()}));
  cancel.focus();
 }
 const history=[];
 function refreshPlacement(){
  const ways=B.orientation(v);
  mode.value=String(ways);
  visualTurn.checked=v.rotateModel!==false;offset.value=String(v.yRotationOffset??180);
  fixedAngle.value=String(v.rotation||0);
  directionHelp.hidden=offset.parentElement.hidden=visualTurn.parentElement.hidden=!ways;
  boxesHelp.hidden=ways!==16||!visualTurn.checked;
  requiredVersion.hidden=ways!==16;
  half.checked=!!v.verticalHalf;blockFace.checked=!!v.blockFace;
  halfHelp.hidden=!v.verticalHalf;
  raise.checked=!!v.raiseTop;
  raise.parentElement.hidden=!v.verticalHalf||!!v.slab||!v.raiseTop&&(!v.geometry||v.geometry===B.full);
  boxHelp.hidden=raise.parentElement.hidden;
  example.hidden=!rp&&!v.slab;
  example.textContent=t(v.slab?'Restore previous model':'Create sample slab');
  slabHelp.hidden=!v.slab;
  undoPlacement.hidden=!history.length;
  tech.textContent=B.placementStates(v).map(s=>s.id).join(' · ');
  // The example is an overlay. Restore the previous geometry and boxes
  // exactly when leaving it, including deliberate custom dimensions.
  model.parentElement.hidden=geoId.parentElement.hidden=hit.hidden=!!v.slab;
 }
 function changePlacement(delta,confirmed=false){
  clearPrompt();
  if(!delta&&!history.length)return;
  const undo=!delta;
  const changes=undo?history.at(-1):{...delta};
  if(!undo&&changes.verticalHalf===false){
   if(v.slab)changes.slab=false;
   if(v.raiseTop)changes.raiseTop=false;
  }
  const next=B.placementStates({...v,...changes});
  const leaving=B.placementStates(v).filter(s=>!next.some(n=>n.id===s.id));
  const affected=(v.permutations||[]).filter(p=>leaving.some(s=>s.id===p.state));
  const commit=()=>{
   if(undo)history.pop();
   else{
    history.push(Object.fromEntries(Object.keys(changes).map(k=>[k,v[k]])));
    if(history.length>32)history.shift();
   }
   for(const [k,value] of Object.entries(changes))if(value===undefined)delete v[k];else v[k]=value;
   refreshPlacement();stateChoices();permutations();refreshSlots();redraw();
  };
  // Never remove a variant as a side effect of changing its input. The
  // creator can reassign or remove each one explicitly, then try again.
  if(affected.length){
   refreshPlacement();
   promptChange(t('Variants')+' · '+t('Uses this state')+' · '+affected.map(p=>p.state+' = '+t(p.value)).join(', '));
   action(prompt,t('Variants'),()=>{setMode(true);variants.open=true;variants.querySelector('summary').focus()});
  }else if(!undo&&!confirmed&&changes.verticalHalf===false&&(v.slab||v.raiseTop)){
   refreshPlacement();
   promptChange(t('Uses this state')+' · '+t(v.slab?'Restore previous model':'Raise the top variant by 8 units'),'confirmRemoval',()=>changePlacement(delta,true));
  }else commit();
 }
 clearPrompt();refreshPlacement();
 const variants=group(advanced,t('States')+' · '+t('Variants'));
 hint(variants,t('Choose a state value to change the texture, light or rotation.'));
 hint(variants,t('Separate values with commas.')+' · dry,wet · true,false · 0,1,2');
 const stateRows=el(variants,'div','');
 const nextState=()=>o.namespace+':style'+((v.states?.length||0)+1);
 button(variants,'+ '+t('States'),()=>{
  (v.states??=[]).push({id:nextState(),values:'dry,wet'});states();stateChoices();permutations();redraw();
 },'flat');
 const variantRows=el(variants,'div','');
 const stateList=()=>[...B.placementStates(v),...(v.states||[])];
 const addVariant=button(variants,'+ '+t('Variants'),()=>{
  const list=stateList();
  const s=list.find(x=>x.id==='minecraft:vertical_half')||list[0];
  (v.permutations??=[]).push({state:s.id,value:String(B.values(s.values).at(-1)),texture:'gold_block'});
  permutations();redraw();
 },'flat');
 function entries(parent,key,refresh,each){
  parent.replaceChildren();
  for(const [i,row] of (v[key]||[]).entries()){
   const box=el(parent,'div','','block-entry');
   each(box,row,i);
   button(box,'− '+t('Remove'),()=>{v[key].splice(i,1);refresh();redraw()},'flat');
  }
 }
 function states(){
  entries(stateRows,'states',()=>{states();permutations();stateChoices()},(p,s)=>{
   const id=field(p,tr('Identificador'),s.id,x=>{
    for(const q of v.permutations||[])if(q.state===s.id)q.state=x;
    s.id=x;redraw();
   },128);
   const list=field(p,t('Values'),s.values,x=>{s.values=x;redraw()},256);
   list.onchange=id.onchange=()=>{stateChoices();permutations()};
  });
 }
 function permutations(){
  const list=stateList();
  addVariant.disabled=!list.length;
  entries(variantRows,'permutations',permutations,(p,row)=>{
   const pair=columns(p);
   const current=list.find(s=>s.id===row.state);
   combo(pair,t('States'),list.map(s=>({id:s.id,label:stateLabel(s.id)})),row.state,x=>{
    try{row.value=String(B.values(list.find(s=>s.id===x).values)[0]);row.state=x;redraw()}
    catch(e){status(e.message)}
    permutations();
   }).dataset.variantState='';
   let options=[];
   try{options=B.values(current?.values).map(String)}catch{}
   choices(pair,t('Values'),options,row.value,x=>{row.value=x;redraw()}).dataset.variantValue='';
   combo(p,tr('Apariencia'),[{id:'',label:'—'},...textureOptions()],row.texture||'',x=>{row.texture=x;redraw()});
   const overrides=columns(p);
   num(overrides,tr('Luz emitida'),row.light??'',0,15,1,x=>Number.isNaN(x)?delete row.light:row.light=x);
   choices(overrides,t('Rotation'),['',...B.angles],row.rotation??'',x=>{if(x==='')delete row.rotation;else row.rotation=Number(x);redraw()});
  });
 }
 const currentState=Object.create(null);
 function stateLabel(id){
  return ({
   'minecraft:cardinal_direction':t('4 directions'),
   'minecraft:sixteen_way_rotation':t('16 directions'),
   'minecraft:vertical_half':t('Top or bottom half'),
   'minecraft:block_face':t('Placement face')
  })[id]||id;
 }
 function stateChoices(){
  statePane.replaceChildren();
  const list=stateList();
  for(const id of Object.keys(currentState))if(!list.some(s=>s.id===id))delete currentState[id];
  if(list.length){
   hint(statePane,t('Preview only'));
   const grid=columns(statePane);
   grid.style.alignItems='end';
   let count=1;
   for(const {id,values:raw} of list){
    let options;
    try{options=B.values(raw).map(String)}catch{continue}
    count*=options.length;
    if(!options.includes(currentState[id]))currentState[id]=options[0];
    const entries=values(options);
    if(id==='minecraft:sixteen_way_rotation')entries.forEach((row,i)=>{
     row.label+=' · '+(globalThis.BridgeLocale?.number?.(String(i*22.5))??i*22.5)+'°'+(i%4?'':' · '+t(['south','west','north','east'][i/4]));
    });
    const pick=combo(grid,stateLabel(id),entries,currentState[id],x=>{currentState[id]=x;preview.state(currentState)});
    pick.dataset.previewState=id;pick.title=id;
   }
   const total=hint(statePane,t('States')+' · '+count+' / 65536');
   total.dataset.combinations=String(count);
   if(count>65536)total.className='warning';
  }
  preview.state(currentState);
 }
 const behavior=group(advanced,'Redstone · '+t('Lighting'));
 num(behavior,t('Light blocked')+' · light_dampening',v.dampening??'',0,15,1,x=>Number.isNaN(x)?delete v.dampening:v.dampening=x);
 if(r.redstone){
  flag(behavior,t('Conducts redstone power'),v,'redstone');
  flag(behavior,t('Wire can step down'),v,'stepDown');
  technical(behavior,'minecraft:redstone_conductivity');
 }else hint(behavior,'redstone_conductivity · '+t('Requires')+' '+SuperiorBedrock.contract.redstone);
 const mining=group(advanced,t('Mining speed'));
 technical(mining,'item_specific_speeds');
 if(r.itemSpeeds){
  hint(mining,t('Check world experiments')+' · Upcoming Creator Features');
  const list=el(mining,'datalist','');list.id='block-items';
  const speedRows=el(mining,'div','');
  function speeds(){
   entries(speedRows,'speeds',speeds,(p,s)=>{
    const item=field(p,tr('Objeto'),s.item,x=>{s.item=x;redraw()},256);item.setAttribute('list',list.id);
    item.oninput=()=>{s.item=item.value;redraw();filter(item.value)};
    item.onfocus=()=>filter(item.value);
    num(p,t('Mining speed')+' · destroy_speed',s.destroy_speed,0,1000000,'any',x=>s.destroy_speed=x);
   });
  }
  let query=0;
  async function filter(s){
   const token=++query;
   const items=await catalog().catch(()=>null);
   if(!items||abort.signal.aborted||query!==token)return;
   list.replaceChildren();
   for(const id of items.groups.items.filter(x=>x.includes(s)).slice(0,80))list.append(new Option(id,id));
  }
  button(mining,'+ '+tr('Objeto'),()=>{(v.speeds??=[]).push({item:'minecraft:iron_pickaxe',destroy_speed:2});speeds();redraw()},'flat');
  speeds();
 }else hint(mining,t('Requires')+' '+SuperiorBedrock.contract.itemSpeeds);
 const script=group(advanced,t('Tags')+' · '+t('Custom components'));
 script.dataset.blockComponents='';
 function list(p,key,label,example){
  const input=field(p,label,(v[key]||[]).join(', '),x=>{v[key]=x.split(',').map(s=>s.trim()).filter(Boolean);redraw()},1024);
  input.placeholder=example;
 }
 hint(script,t('Separate values with commas.'));
 list(script,'tags',t('Tags')+' · '+(r.blockTags?'minecraft:tags':'tag:'),o.namespace+':wood');
 const bp=F.root(pr,'BP'),blockPath=()=>bp+'/blocks/'+o.slug+'.json';
 const componentIds=()=>o.visual?.custom||[];
 const blockId=()=>o.namespace+':'+o.slug;
 const plainPreview=()=>JSON.stringify(ArtFiles.apply('block',o,B.build({...o,id:blockId()})),null,2);
 let extra=null,scan,checkUse,guide,pending,custom,find,results;
 function previewText(){
  const text=plainPreview();
  if(!extra)return text;
  return guide.mergeCard(blockPath(),extra.text,extra.expected,text)||extra.text;
 }
 if(r.customV2){
  custom=field(script,t('Custom components'),componentIds().join(', '),x=>{
   v.custom=x.split(',').map(s=>s.trim()).filter(Boolean);
   redraw();showIds();
  },8192);
  custom.dataset.customIds='';custom.placeholder=o.namespace+':switch';
  custom.autocapitalize='none';custom.spellcheck=false;
  find=field(script,t('Find a block registration'),'',()=>search(),256);
  find.type='search';find.autocapitalize='none';find.spellcheck=false;
  results=el(script,'div','','block-tools');
 }else hint(script,'Custom Components V2 · '+t('Requires')+' '+SuperiorBedrock.contract.customV2);
 const rows=el(script,'div',''),notice=hint(script,'');
 function search(){
  if(!results)return;
  results.replaceChildren();
  const query=find.value.trim().toLowerCase();
  const names=new Set((scan?.records||[]).filter(x=>x.pack===bp&&x.eligible&&B.customId(x.id)&&
   !componentIds().includes(x.id)&&x.id.toLowerCase().includes(query)).map(x=>x.id));
  for(const id of [...names].sort().slice(0,12)){
   const pick=action(results,'+ '+id,()=>{
    if(componentIds().length>=32)throw Error(t('Check settings')+' · 32');
    custom.value=[...componentIds(),id].join(', ');custom.oninput();
   });
   pick.dataset.registration=id;
  }
 }
 function showIds(){
  rows.replaceChildren();search();
  if(!scan||!scan.packs.some(p=>p.pack===bp))return;
  const ids=new Set(componentIds().slice(0,32));
  function show(row,file){
   const item=el(rows,'div','','block-entry');item.dataset.customStatus=row.status;
   el(item,'strong',row.id,'id');
   if(file)hint(item,t('Stored in the block file')+(row.permutation>=0?' · permutations['+row.permutation+']':''));
   el(item,'p',row.message,row.status==='ok'?'signal':'warning');
   const details=group(item,tr('Ver archivos (')+bp+')');
   technical(details,row.detail);
   if(row.params&&Object.keys(row.params).length)el(details,'pre',JSON.stringify(row.params,null,2));
   button(item,t('Review registration'),async()=>{
    const current=file?row:checkUse(scan,{...row,path:blockPath(),blockId:blockId(),draft:true});
    const changed=await guide.guide(pr,file?current:{...current,preview:previewText()});
    if(changed&&!abort.signal.aborted)await refresh();
   },'flat');
  }
  for(const id of ids)if(B.customId(id)){
   const row=scan.uses.find(x=>x.path===blockPath()&&x.id===id&&x.permutation===-1);
   show(checkUse(scan,{id,pack:bp,path:blockPath(),format:version,blockId:blockId(),params:row?.params}),false);
  }
  if(old)for(const u of scan.uses.filter(x=>x.path===blockPath()&&(x.legacy||x.permutation>=0||!ids.has(x.id))).slice(0,32))show(u,true);
 }
 async function refresh(){
  if(abort.signal.aborted)return;
  pending?.abort();
  const {signal}=pending=new AbortController();
  notice.textContent=tr('Analizando')+'…';
  try{
   const [api,help]=await Promise.all([import('./custom-block.js'),import('./custom-guide.js')]);
   const data=await api.inspectProject(pr,{signal});
   if(signal.aborted||pr.app.project!==pr)return;
   scan=data;checkUse=api.inspectUse;guide=help;
   // Keep only the lightweight index and current block in the open panel.
   const text=old&&scan.ctx.files.get(blockPath());
   delete scan.ctx;
   extra=null;
   if(text&&scan.uses.some(x=>x.path===blockPath())){
    const prev={...old,id:blockId()};
    const expected=JSON.stringify(ArtFiles.apply('block',prev,B.build(prev)),null,2);
    if(text.trim()!==expected)extra={text,expected};
   }
   notice.textContent='';showIds();redraw();
  }catch(e){if(!signal.aborted){notice.textContent=t('Check settings');scan=null;showIds()}}
 }
 script.ontoggle=()=>{if(script.open)refresh()};
 button(script,tr('Volver a revisar'),refresh,'flat');
 if(globalThis.SBBlockAssist?.diagnose)button(script,t('My block is missing'),()=>{
  if(!o.slug)throw Error(tr('Escribe el nombre de tu creación.'));
  globalThis.SBEndWorkshop?.();return SBBlockAssist.diagnose(pr,blockId());
 },'flat');
 button(script,tr('Deshacer última operación'),async()=>{
  const history=await CustomJournal.history(pr);
  if(!history)throw Error(tr('No hay una copia disponible.'));
  if(await (await import('./custom-guide.js')).recover(pr))await refresh();
 },'flat');
 let chosen='*';
 const face=choices(faceRow,t('Face'),['*',...B.directions],'*',chooseFace);
 function textureOptions(){
  return [...B.textures,...[...assets.textures.keys()].filter(x=>!B.textures.some(y=>y.id===x)).map(id=>({id,label:id}))];
 }
 function chooseFace(key){
  if(![...face.options].some(x=>x.value===key))return;
  chosen=key;face.value=key;preview.choose(key);faceConfig();
 }
 function refreshSlots(){
  const keys=new Set(['*',...B.directions,...Object.keys(v.faces||{})]);
  const source=v.slab?B.slabGeometry(o)['minecraft:geometry'][0]:assets.geometry.get(v.geometry);
  if(source)for(const f of BlockPreview.mesh(source))if(/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]*$/.test(f.key)&&
    !['__proto__','constructor','prototype'].includes(f.key))keys.add(f.key);
  face.replaceChildren();
  for(const k of keys)face.add(new Option(k==='*'?t('All faces'):t(k),k));
  chooseFace(keys.has(chosen)?chosen:'*');
 }
 function faceConfig(){
  faceFields.replaceChildren();facePanel.replaceChildren();
  const row=v.faces?.[chosen]||{};
  const writable=()=>((v.faces??={})[chosen]??={});
  const save=(key,value)=>{writable()[key]=value;redraw()};
  if(chosen!=='*'){
   hint(faceFields,t('The selected face overrides the base texture.'));
   combo(faceFields,tr('Apariencia')+' · '+t(chosen),[{id:'',label:t('Base texture')},...textureOptions()],row.texture||'',x=>{
    if(x)return save('texture',x);
    const current=v.faces?.[chosen];
    if(current){
     delete current.texture;
     if(!Object.keys(current).length)delete v.faces[chosen];
    }
    faceConfig();redraw();
   });
  }
  const heading=el(facePanel,'div',chosen==='*'?t('All faces'):t(chosen),'block-status');
  heading.dataset.face=chosen;
  const ao=row.ambient_occlusion??r.ao.default;
  if(r.ao.types.includes('number')&&typeof ao==='number')
   num(facePanel,t('Shadow intensity')+' · ambient_occlusion',ao,r.ao.min,r.ao.max,'any',x=>writable().ambient_occlusion=x);
  else check(facePanel,t('Shadow intensity')+' · ambient_occlusion',!!ao,x=>save('ambient_occlusion',x));
  if(r.ao.types.length===2)button(facePanel,typeof ao==='boolean'?'0.0 – 10.0':'true / false',()=>{
   save('ambient_occlusion',typeof ao==='boolean'?1:true);faceConfig();
  },'flat');
  check(facePanel,t('Darker sides')+' · face_dimming',row.face_dimming??true,x=>save('face_dimming',x));
  button(facePanel,t('Reset'),()=>{if(v.faces)delete v.faces[chosen];faceConfig();redraw()},'flat');
 }
 function fill(select,items,value){
  if(value&&!items.some(row=>row.id===value))items.push({id:value,label:value});
  select.replaceChildren(...items.map(({id,label})=>new Option(label,id)));select.value=value;
 }
 function resources(){
  fill(base,textureOptions(),v.texture||o.texture);
  fill(model,[{id:B.full,label:t('Full cube')},...values([...assets.geometry.keys()])],v.geometry||B.full);
  cullList.replaceChildren(...[...assets.culling].map(x=>new Option(x,x)));
  if(cullShape)fill(cullShape,values(['',...assets.shapes]),v.culling_shape||'');
  refreshSlots();permutations();redraw();
 }
 let timer=0;
 function redraw(){
  generated.textContent=o.namespace+':'+o.slug+' · '+version;
  appearance.hidden=!!o.art;
  alphaHelp.hidden=!['blend','alpha_test'].includes(v.render_method);
  if(document.activeElement!==geoId&&host.getRootNode().activeElement!==geoId)geoId.value=v.geometry||B.full;
  if([...model.options].some(option=>option.value===(v.geometry||B.full)))model.value=v.geometry||B.full;
  renderAdvanced.value=render.value;
  refreshPlacement();
  preview.request();
  clearTimeout(timer);
  if(codePanel.open)timer=setTimeout(()=>{
   try{
    code.textContent=previewText();
   }catch(e){code.textContent=e.message}
  },120);
 }
 codePanel.ontoggle=()=>{if(codePanel.open&&old&&!scan)refresh();redraw()};
 states();stateChoices();resources();
 assets.scan().catch(()=>{assets.partial=true}).finally(()=>{if(!abort.signal.aborted)resources()});
 return {
  slabConflict(error){
   if(!error.slabConflict||!v.slab||abort.signal.aborted)return false;
   orient.open=true;status('');
   const copy=(v.slabCopy||1)+1;
   promptChange(error.message+(copy<=999?' → '+B.slabId(blockId(),copy):''));
   if(copy<=999){
    placement('copySlab',action(prompt.lastElementChild,t('Create separate model'),()=>{
     clearPrompt();changePlacement({slabCopy:copy});
    }));
   }
   prompt.scrollIntoView({block:'nearest'});
   return true;
  },
  validate(){
   o.name=o.name.trim();
   if(!o.name){setMode(false);name.focus();throw Error(tr('Escribe el nombre de tu creación.'))}
   if(!o.slug&&!manual){o.slug=autoId(o.name);idInput.value=o.slug}
   if(!F.valid(o.namespace)||!F.valid(o.slug)){setMode(false);ids.open=true}
   if(v.culling_shape&&(!v.culling||!v.slab&&(!v.geometry||v.geometry===B.full)))throw Error('culling_shape · '+t('Requires')+' culling + geometry.*');
   if(v.raiseTop&&!v.slab){
    const points=BlockPreview.mesh(assets.geometry.get(v.geometry)).flatMap(f=>f.points);
    if(!points.length||points.some(([,y])=>!Number.isFinite(y)||y<0||y>8)||
      [v.collision,v.selection].some(b=>b!==false&&!(b?.origin?.[1]+b?.size?.[1]<=8))){
     orient.open=true;raise.focus();throw Error(t('Keep both boxes and the model within the bottom 8 units before raising them.'));
    }
   }
   if(JSON.stringify(o).length>60000)throw Error(t('Check settings')+' · 60000');
  },
  destroy(){
   pending?.abort();abort.abort();clearTimeout(timer);preview.destroy();dialog.classList.remove('block-dialog');
  }
 };
}
globalThis.BlockVisual={open,summary,label:text,inventory};
})();
