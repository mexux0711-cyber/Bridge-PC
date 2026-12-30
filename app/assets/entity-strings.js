// Superior Bridge · IMe and hirxs · GPL-3.0
// On-demand Entity Designer vocabulary. Common controls follow UI Designer.
// The caller supplies Spanish so context-specific wording stays intact.
(() => {
'use strict';
const languages=['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl'];
const terms=new Map();
const catalog=`
Preview|Vista previa|Prévia|Aperçu|Vorschau|Просмотр|预览|預覽|プレビュー|미리 보기|Voorbeeld
Advanced|Avanzado|Avançado|Avancé|Erweitert|Расширенный|高级|進階|詳細|고급|Geavanceerd
Basic|Básico|Básico|Base|Grundlagen|Основы|基础|基本|基本|기본|Basis
Close|Cerrar|Fechar|Fermer|Schließen|Закрыть|关闭|關閉|閉じる|닫기|Sluiten
Undo|Deshacer|Desfazer|Annuler|Rückgängig|Отменить|撤销|復原|元に戻す|실행 취소|Ongedaan maken
Redo|Rehacer|Refazer|Rétablir|Wiederholen|Повторить|重做|重做|やり直す|다시 실행|Opnieuw
Textures|Texturas|Texturas|Textures|Texturen|Текстуры|纹理|材質|テクスチャ|텍스처|Texturen
Reading project…|Leyendo proyecto…|Lendo projeto…|Lecture du projet…|Projekt wird geladen…|Чтение проекта…|读取项目中…|讀取專案中…|読み込み中…|프로젝트 읽는 중…|Project laden…
Import PNG|Importar PNG|Importar PNG|Importer un PNG|PNG importieren|Импорт PNG|导入 PNG|匯入 PNG|PNGを取り込む|PNG 가져오기|PNG importeren
Grid|Cuadrícula|Grade|Grille|Raster|Сетка|网格|格線|グリッド|격자|Raster
Width|Ancho|Largura|Largeur|Breite|Ширина|宽度|寬度|幅|너비|Breedte
Height|Alto|Altura|Hauteur|Höhe|Высота|高度|高度|高さ|높이|Hoogte
Restart|Reiniciar|Reiniciar|Relancer|Neu starten|Перезапустить|重启|重新啟動|再開|다시 시작|Herstarten
Top|Arriba|Acima|Haut|Oben|Сверху|上|上|上|위|Boven
Namespace|Espacio de nombres|Espaço de nomes|Espace de noms|Namensraum|Пространство имён|命名空间|命名空間|名前空間|네임스페이스|Naamruimte
Color|Color|Cor|Couleur|Farbe|Цвет|颜色|顏色|色|색상|Kleur
Sound|Sonido|Som|Son|Ton|Звук|声音|聲音|音|소리|Geluid
None|Ninguno|Nenhum|Aucun|Keine|Нет|无|無|なし|없음|Geen
Zoom out|Alejar|Afastar|Dézoomer|Verkleinern|Уменьшить|缩小|縮小|縮小|축소|Uitzoomen
Zoom in|Acercar|Aproximar|Zoomer|Vergrößern|Увеличить|放大|放大|拡大|확대|Inzoomen
Pan|Desplazar|Mover vista|Déplacer|Verschieben|Перемещение|平移|平移|移動|이동|Verschuiven
Pause|Pausar|Pausar|Pause|Pause|Пауза|暂停|暫停|一時停止|일시정지|Pauzeren
Review changes|Revisar cambios|Revisar alterações|Vérifier les changements|Änderungen prüfen|Проверить изменения|检查更改|檢查變更|変更を確認|변경 검토|Wijzigingen controleren
Create an entity|Crear una entidad|Criar uma entidade|Créer une entité|Entität erstellen|Создать сущность|创建实体|建立實體|エンティティを作成|엔티티 만들기|Entiteit maken
Choose a starting point. You can change the settings later.|Elige un punto de partida. Después puedes cambiar los ajustes.|Escolha um modelo. Você pode ajustar as opções depois.|Choisissez un modèle. Vous pourrez modifier les réglages ensuite.|Wähle eine Vorlage. Du kannst die Einstellungen später ändern.|Выберите шаблон. Настройки можно изменить позже.|选择起点，稍后可更改设置。|選擇起點，稍後可變更設定。|ひな形を選択します。設定は後で変更できます。|시작할 템플릿을 선택하세요. 설정은 나중에 변경할 수 있습니다.|Kies een uitgangspunt. Je kunt de instellingen later wijzigen.
Blank|En blanco|Em branco|Vierge|Leer|С нуля|空白|空白|空白|빈 템플릿|Leeg
Small golem|Gólem pequeño|Golem pequeno|Petit golem|Kleiner Golem|Маленький голем|小型傀儡|小型魔像|小さなゴーレム|작은 골렘|Kleine golem
Peaceful creature|Criatura pacífica|Criatura pacífica|Créature paisible|Friedliche Kreatur|Мирное существо|和平生物|和平生物|友好的な生き物|온순한 생물|Vreedzaam wezen
Hostile creature|Criatura hostil|Criatura hostil|Créature hostile|Feindliche Kreatur|Враждебное существо|敌对生物|敵對生物|敵対的な生き物|적대적인 생물|Vijandig wezen
Pet|Mascota|Animal de estimação|Animal de compagnie|Haustier|Питомец|宠物|寵物|ペット|반려동물|Huisdier
Companion|Compañero|Companheiro|Compagnon|Begleiter|Спутник|伙伴|夥伴|仲間|동료|Metgezel
Decoration|Decoración|Decoração|Décoration|Dekoration|Декорация|装饰|裝飾|装飾|장식|Decoratie
Flying creature|Criatura voladora|Criatura voadora|Créature volante|Fliegende Kreatur|Летающее существо|飞行生物|飛行生物|空を飛ぶ生き物|비행 생물|Vliegend wezen
Aquatic creature|Criatura acuática|Criatura aquática|Créature aquatique|Wasserwesen|Водное существо|水生生物|水生生物|水生生物|수생 생물|Waterwezen
Start with physics and health. Choose each goal yourself.|Empieza con física y vida. Elige cada comportamiento.|Comece com física e vida. Escolha cada objetivo.|Commencez avec la physique et la santé. Choisissez chaque objectif.|Starte mit Physik und Gesundheit. Wähle die Ziele selbst.|Начните с физики и здоровья. Задайте цели вручную.|从物理和生命值开始，自行选择目标。|從物理與生命值開始，自行選擇目標。|物理特性と体力から始め、目標を選びます。|물리와 체력부터 시작해 목표를 직접 선택하세요.|Begin met fysica en gezondheid. Kies zelf de doelen.
Walks around and stays afloat. Uses the original small hitbox.|Pasea y flota en el agua. Usa la caja de colisión pequeña original.|Passeia e flutua. Usa a caixa de colisão pequena original.|Se promène et flotte. Garde sa petite boîte de collision.|Wandert und bleibt über Wasser. Behält die kleine Hitbox.|Гуляет и держится на воде. Сохраняет малую область столкновений.|会漫步和漂浮，使用原有的小碰撞箱。|會漫步和漂浮，使用原有的小碰撞箱。|歩き回り、水に浮きます。元の小さな当たり判定を使います。|돌아다니며 물에 뜹니다. 원래의 작은 충돌 상자를 사용합니다.|Loopt rond en blijft drijven. Behoudt de kleine hitbox.
Wanders, looks at players and never starts a fight.|Pasea, mira a los jugadores y evita iniciar peleas.|Passeia, olha para os jogadores e não inicia brigas.|Se promène, observe les joueurs et ne provoque pas de combat.|Wandert, beobachtet Spieler und beginnt nie einen Kampf.|Гуляет, смотрит на игроков и не нападает первым.|四处游荡，观察玩家，不主动攻击。|四處遊蕩，觀察玩家，不主動攻擊。|歩き回ってプレイヤーを見ます。自分からは攻撃しません。|돌아다니며 플레이어를 지켜보고 먼저 공격하지 않습니다.|Loopt rond, kijkt naar spelers en begint nooit een gevecht.
Seeks visible players and fights back in melee.|Busca jugadores visibles y responde a los ataques cuerpo a cuerpo.|Procura jogadores visíveis e revida de perto.|Cherche les joueurs visibles et riposte au corps à corps.|Sucht sichtbare Spieler und wehrt sich im Nahkampf.|Ищет видимых игроков и отвечает в ближнем бою.|寻找可见的玩家并近身反击。|尋找可見的玩家並近身反擊。|見えるプレイヤーを探し、近接攻撃で反撃します。|보이는 플레이어를 찾아 근접 공격으로 반격합니다.|Zoekt zichtbare spelers en vecht van dichtbij terug.
Tame it with a bone. It can follow its owner, sit and eat.|Domestícala con un hueso. Puede seguir a su dueño, sentarse y comer.|Dome com um osso. Pode seguir o dono, sentar e comer.|Apprivoisez-le avec un os. Il suit son maître, s’assoit et mange.|Mit einem Knochen zähmbar. Kann folgen, sitzen und fressen.|Приручается костью. Может следовать за хозяином, сидеть и есть.|用骨头驯服。可以跟随主人、坐下和进食。|用骨頭馴服。可以跟隨主人、坐下和進食。|骨で手なずけると、飼い主を追ったり、座ったり、食べたりします。|뼈로 길들이면 주인을 따라가고 앉거나 먹을 수 있습니다.|Tem met een bot. Kan de eigenaar volgen, zitten en eten.
Once tamed, follows and defends its owner.|Una vez domesticado, sigue y defiende a su dueño.|Depois de domado, segue e protege o dono.|Une fois apprivoisé, suit et défend son maître.|Folgt und beschützt nach dem Zähmen seinen Besitzer.|После приручения следует за хозяином и защищает его.|驯服后跟随并保护主人。|馴服後跟隨並保護主人。|手なずけると飼い主についていき、守ります。|길들이면 주인을 따라가며 보호합니다.|Volgt en verdedigt de eigenaar na het temmen.
Stays in place, resists damage and ignores pushes.|Permanece en su sitio, resiste el daño e ignora los empujes.|Fica no lugar, resiste a danos e não é empurrada.|Reste en place, résiste aux dégâts et aux poussées.|Bleibt stehen, widersteht Schaden und lässt sich nicht schieben.|Стоит на месте, устойчива к урону и толчкам.|留在原地，抵抗伤害和推动。|留在原地，抵抗傷害和推動。|その場にとどまり、ダメージと押し出しに耐えます。|제자리를 지키며 피해에 강하고 밀리지 않습니다.|Blijft staan en is bestand tegen schade en duwen.
Chooses destinations in the air and can fly over water.|Elige destinos en el aire y puede sobrevolar el agua.|Escolhe destinos no ar e pode voar sobre a água.|Choisit des destinations en vol et peut survoler l’eau.|Wählt Flugziele und kann Wasser überfliegen.|Выбирает цели в воздухе и может летать над водой.|在空中选择目的地，可以飞越水面。|在空中選擇目的地，可以飛越水面。|空中で目的地を選び、水の上も飛べます。|공중에서 목적지를 정하며 물 위로 날 수 있습니다.|Kiest doelen in de lucht en kan over water vliegen.
Swims and breathes underwater. Spawn it in water.|Nada y respira bajo el agua. Hazla aparecer en el agua.|Nada e respira debaixo d’água. Gere na água.|Nage et respire sous l’eau. Faites-la apparaître dans l’eau.|Schwimmt und atmet unter Wasser. Im Wasser erzeugen.|Плавает и дышит под водой. Создайте в воде.|在水下游泳和呼吸。请在水中生成。|在水下游泳和呼吸。請在水中生成。|水中で泳ぎ、呼吸します。水中に出現させてください。|물속에서 헤엄치고 숨을 쉽니다. 물에 생성하세요.|Zwemt en ademt onder water. Laat het in water verschijnen.
My templates|Mis plantillas|Meus modelos|Mes modèles|Meine Vorlagen|Мои шаблоны|我的模板|我的範本|自分のテンプレート|내 템플릿|Mijn sjablonen
Project entities|Entidades del proyecto|Entidades do projeto|Entités du projet|Projektentitäten|Сущности проекта|项目实体|專案實體|プロジェクトのエンティティ|프로젝트 엔티티|Projectentiteiten
Find by name or path|Buscar nombre o ruta|Buscar por nome ou caminho|Chercher par nom ou chemin|Nach Name oder Pfad suchen|Поиск по имени или пути|按名称或路径查找|依名稱或路徑尋找|名前またはパスで検索|이름 또는 경로로 검색|Zoek op naam of pad
entities|entidades|entidades|entités|Entitäten|сущностей|个实体|個實體|エンティティ|엔티티|entiteiten
Local draft|Borrador local|Rascunho local|Brouillon local|Lokaler Entwurf|Локальный черновик|本地草稿|本機草稿|ローカルの下書き|로컬 초안|Lokaal concept
Resume|Retomar|Retomar|Reprendre|Fortsetzen|Продолжить|继续|繼續|再開|이어서 편집|Hervatten
Discard|Descartar|Descartar|Abandonner|Verwerfen|Удалить черновик|丢弃|捨棄|破棄|버리기|Verwerpen
Recover save|Recuperar guardado|Recuperar salvamento|Récupérer la sauvegarde|Speicherung wiederherstellen|Восстановить сохранение|恢复保存|復原儲存|保存を復旧|저장 복구|Opslag herstellen
Undo last save|Deshacer guardado|Desfazer último salvamento|Annuler le dernier enregistrement|Letztes Speichern rückgängig machen|Отменить последнее сохранение|撤销上次保存|復原上次儲存|前回の保存を元に戻す|마지막 저장 취소|Laatste opslag ongedaan maken
Gallery|Galería|Galeria|Galerie|Galerie|Галерея|图库|圖庫|ギャラリー|갤러리|Galerij
Review & save|Revisar y guardar|Revisar e salvar|Vérifier et enregistrer|Prüfen und speichern|Проверить и сохранить|检查并保存|檢查並儲存|確認して保存|검토 및 저장|Controleren en opslaan
Save files|Guardar archivos|Salvar arquivos|Enregistrer les fichiers|Dateien speichern|Сохранить файлы|保存文件|儲存檔案|ファイルを保存|파일 저장|Bestanden opslaan
Saving…|Guardando…|Salvando…|Enregistrement…|Speichern…|Сохранение…|正在保存…|正在儲存…|保存中…|저장 중…|Opslaan…
Save as a project template|Guardar como plantilla del proyecto|Salvar como modelo do projeto|Enregistrer comme modèle du projet|Als Projektvorlage speichern|Сохранить как шаблон проекта|另存为项目模板|另存為專案範本|プロジェクトのテンプレートとして保存|프로젝트 템플릿으로 저장|Opslaan als projectsjabloon
Template name (optional)|Nombre de plantilla (opcional)|Nome do modelo (opcional)|Nom du modèle (facultatif)|Vorlagenname (optional)|Имя шаблона (необязательно)|模板名称（可选）|範本名稱（選填）|テンプレート名（任意）|템플릿 이름(선택 사항)|Sjabloonnaam (optioneel)
Entity saved|Entidad guardada|Entidade salva|Entité enregistrée|Entität gespeichert|Сущность сохранена|实体已保存|實體已儲存|エンティティを保存しました|엔티티 저장됨|Entiteit opgeslagen
files|archivos|arquivos|fichiers|Dateien|файлов|个文件|個檔案|ファイル|파일|bestanden
Edit again|Seguir editando|Editar novamente|Modifier à nouveau|Erneut bearbeiten|Изменить снова|再次编辑|再次編輯|もう一度編集|다시 편집|Opnieuw bewerken
Done|Listo|Concluir|Terminer|Fertig|Готово|完成|完成|完了|완료|Klaar
Back|Volver|Voltar|Retour|Zurück|Назад|返回|返回|戻る|뒤로|Terug
General|General|Geral|Général|Allgemein|Общие|常规|一般|全般|일반|Algemeen
Model|Modelo|Modelo|Modèle|Modell|Модель|模型|模型|モデル|모델|Model
Hitbox|Colisión|Caixa de colisão|Boîte de collision|Hitbox|Область столкновений|碰撞箱|碰撞箱|当たり判定|충돌 상자|Hitbox
Animations|Animaciones|Animações|Animations|Animationen|Анимации|动画|動畫|アニメーション|애니메이션|Animaties
Movement|Movimiento|Movimento|Déplacement|Bewegung|Движение|移动|移動|移動|이동|Beweging
Combat|Combate|Combate|Combat|Kampf|Бой|战斗|戰鬥|戦闘|전투|Gevecht
Interaction|Interacción|Interação|Interaction|Interaktion|Взаимодействие|交互|互動|インタラクション|상호작용|Interactie
Sounds & particles|Sonidos y partículas|Sons e partículas|Sons et particules|Töne und Partikel|Звуки и частицы|声音与粒子|音效與粒子|サウンドとパーティクル|소리 및 입자|Geluiden en deeltjes
Spawn egg|Huevo generador|Ovo gerador|Œuf d’apparition|Spawn-Ei|Яйцо призыва|刷怪蛋|生怪蛋|スポーンエッグ|생성 알|Spawnei
Files & components|Archivos y componentes|Arquivos e componentes|Fichiers et composants|Dateien und Komponenten|Файлы и компоненты|文件与组件|檔案與元件|ファイルとコンポーネント|파일 및 구성 요소|Bestanden en componenten
Display name|Nombre visible|Nome de exibição|Nom affiché|Anzeigename|Отображаемое имя|显示名称|顯示名稱|表示名|표시 이름|Weergavenaam
Identifier|Identificador|Identificador|Identifiant|Kennung|Идентификатор|标识符|識別碼|識別子|식별자|Identificatiecode
Apply suggestion|Aplicar sugerencia|Aplicar sugestão|Appliquer la suggestion|Vorschlag anwenden|Применить совет|应用建议|套用建議|提案を適用|제안 적용|Suggestie toepassen
Restore category defaults|Restaurar valores de la categoría|Restaurar padrões da categoria|Réinitialiser la catégorie|Kategorie zurücksetzen|Сбросить категорию|重置此类别|重設此類別|カテゴリを初期化|범주 기본값 복원|Categorie herstellen
Fit to model|Ajustar al modelo|Ajustar ao modelo|Adapter au modèle|An Modell anpassen|Подогнать под модель|适配模型|符合模型大小|モデルに合わせる|모델에 맞추기|Aan model aanpassen
Families|Familias|Famílias|Familles|Familien|Семейства|生物族|生物家族|ファミリー|개체군|Families
Maximum health|Vida máxima|Vida máxima|Santé maximale|Maximale Gesundheit|Максимум здоровья|最大生命值|生命值上限|最大体力|최대 체력|Maximale gezondheid
Starting health|Vida inicial|Vida inicial|Santé initiale|Anfangsgesundheit|Начальное здоровье|初始生命值|初始生命值|初期体力|시작 체력|Begingezondheid
Knockback resistance|Resistencia al retroceso|Resistência à repulsão|Résistance au recul|Rückstoßresistenz|Сопротивление отбрасыванию|击退抗性|擊退抗性|ノックバック耐性|밀치기 저항|Terugslagweerstand
Scale|Escala|Escala|Échelle|Skalierung|Масштаб|缩放比例|縮放比例|拡大率|크기 배율|Schaal
Gravity|Gravedad|Gravidade|Gravité|Schwerkraft|Гравитация|重力|重力|重力|중력|Zwaartekracht
Block collision|Colisión con bloques|Colisão com blocos|Collision avec les blocs|Blockkollision|Столкновения с блоками|方块碰撞|方塊碰撞|ブロックとの衝突|블록 충돌|Botsen met blokken
Fire immunity|Inmunidad al fuego|Imunidade ao fogo|Immunité au feu|Feuerimmunität|Защита от огня|火焰免疫|火焰免疫|炎ダメージ無効|화염 면역|Immuun voor vuur
Block damage|Impedir daño|Bloquear dano|Bloquer les dégâts|Schaden verhindern|Блокировать урон|阻止伤害|阻擋傷害|ダメージを防ぐ|피해 차단|Schade blokkeren
Pushed by entities|Empuje de entidades|Empurrada por entidades|Poussée par les entités|Durch Entitäten verschiebbar|Толкается сущностями|可被实体推动|可被實體推動|エンティティに押される|엔티티에 밀림|Duwbaar door entiteiten
Pushed by blocks|Empuje de bloques|Empurrada por blocos|Poussée par les blocs|Durch Blöcke verschiebbar|Толкается блоками|可被方块推动|可被方塊推動|ブロックに押される|블록에 밀림|Duwbaar door blokken
Name tag|Etiqueta de nombre|Etiqueta de nome|Étiquette|Namensschild|Бирка|命名牌|命名牌|名札|이름표|Naamkaartje
Persistent|Persistente|Persistente|Persistante|Dauerhaft|Не исчезает|持续存在|持續存在|消滅しない|사라지지 않음|Blijft bestaan
Allow /summon|Permitir /summon|Permitir /summon|Autoriser /summon|/summon erlauben|Разрешить /summon|允许 /summon|允許 /summon|/summon を許可|/summon 허용|/summon toestaan
Movement speed|Velocidad de movimiento|Velocidade de movimento|Vitesse de déplacement|Bewegungsgeschwindigkeit|Скорость движения|移动速度|移動速度|移動速度|이동 속도|Bewegingssnelheid
Roam randomly|Pasear al azar|Andar ao acaso|Errer au hasard|Zufällig umherwandern|Бродить случайно|随机游荡|隨機遊蕩|ランダムに歩き回る|무작위 배회|Willekeurig rondlopen
Look at players|Mirar a los jugadores|Olhar para jogadores|Regarder les joueurs|Spieler ansehen|Смотреть на игроков|看向玩家|看向玩家|プレイヤーを見る|플레이어 바라보기|Naar spelers kijken
Look distance|Distancia de mirada|Distância de visão|Distance de vision|Sichtweite|Дальность обзора|视距|視距|視認距離|시야 거리|Kijkafstand
Stay afloat|Flotar en el agua|Manter-se à tona|Rester à flot|Über Wasser bleiben|Держаться на воде|保持漂浮|保持漂浮|水面に浮く|물에 뜨기|Blijven drijven
Avoid water|Evitar el agua|Evitar água|Éviter l’eau|Wasser meiden|Избегать воды|避开水域|避開水域|水を避ける|물 피하기|Water vermijden
Avoid dangerous blocks|Evitar bloques peligrosos|Evitar blocos perigosos|Éviter les blocs dangereux|Gefährliche Blöcke meiden|Избегать опасных блоков|避开危险方块|避開危險方塊|危険なブロックを避ける|위험한 블록 피하기|Gevaarlijke blokken vermijden
Follow another mob|Seguir a otra criatura|Seguir outra criatura|Suivre une autre créature|Anderer Kreatur folgen|Следовать за другим мобом|跟随其他生物|跟隨其他生物|他のモブを追う|다른 몹 따라가기|Ander wezen volgen
Preferred entity|Entidad preferida|Entidade preferida|Entité préférée|Bevorzugte Entität|Предпочитаемая сущность|首选实体|優先實體|優先するエンティティ|선호 엔티티|Voorkeursentiteit
Families to follow|Familias que seguirá|Famílias a seguir|Familles à suivre|Zu verfolgende Familien|За какими семействами следовать|跟随的生物族|跟隨的生物家族|追いかけるファミリー|따라갈 개체군|Te volgen families
Follow a held item|Seguir un objeto en la mano|Seguir item na mão|Suivre un objet tenu|Gehaltenem Gegenstand folgen|Следовать за предметом в руке|跟随手持物品|跟隨手持物品|手に持ったアイテムを追う|손에 든 아이템 따라가기|Voorwerp in de hand volgen
Lure item|Objeto de atracción|Isca|Objet d’attraction|Lockmittel|Приманка|引诱物品|引誘物品|誘導用アイテム|유인 아이템|Lokmiddel
Attack players|Atacar a jugadores|Atacar jogadores|Attaquer les joueurs|Spieler angreifen|Атаковать игроков|攻击玩家|攻擊玩家|プレイヤーを攻撃|플레이어 공격|Spelers aanvallen
Attack selected families|Atacar a familias concretas|Atacar famílias selecionadas|Attaquer les familles choisies|Ausgewählte Familien angreifen|Атаковать выбранные семейства|攻击指定生物族|攻擊指定生物家族|選択したファミリーを攻撃|선택한 개체군 공격|Gekozen families aanvallen
Target families|Familias objetivo|Famílias alvo|Familles ciblées|Zielfamilien|Семейства целей|目标生物族|目標生物家族|標的のファミリー|대상 개체군|Doelfamilies
Fight back|Contraatacar|Revidar|Riposter|Zurückschlagen|Контратаковать|反击|反擊|反撃する|반격|Terugvechten
Flee from danger|Huir del peligro|Fugir do perigo|Fuir le danger|Vor Gefahr fliehen|Убегать от опасности|逃离危险|逃離危險|危険から逃げる|위험에서 도망치기|Voor gevaar vluchten
Families to avoid|Familias que evitará|Famílias a evitar|Familles à éviter|Zu meidende Familien|Опасные семейства|避开的生物族|避開的生物家族|避けるファミリー|피할 개체군|Te vermijden families
Attack damage|Daño de ataque|Dano de ataque|Dégâts d’attaque|Angriffsschaden|Урон атаки|攻击伤害|攻擊傷害|攻撃力|공격력|Aanvalsschade
Attack cooldown|Espera entre ataques|Intervalo entre ataques|Délai entre attaques|Angriffspause|Интервал атак|攻击间隔|攻擊間隔|攻撃間隔|공격 대기 시간|Aanvalsinterval
Detection range|Distancia de detección|Alcance de detecção|Portée de détection|Erkennungsreichweite|Дальность обнаружения|侦测范围|偵測範圍|検知範囲|감지 범위|Detectiebereik
Tameable|Domesticable|Domesticável|Apprivoisable|Zähmbar|Можно приручить|可驯服|可馴服|手なずけ可能|길들이기 가능|Tembaar
Taming item|Objeto de domesticación|Item para domar|Objet d’apprivoisement|Zähmungsgegenstand|Предмет для приручения|驯服物品|馴服物品|手なずけ用アイテム|길들이기 아이템|Voorwerp om te temmen
Taming probability|Probabilidad de domesticación|Chance de domar|Chance d’apprivoisement|Zähmungschance|Шанс приручения|驯服概率|馴服機率|手なずけ成功率|길들이기 확률|Temkans
Follow owner|Seguir al dueño|Seguir o dono|Suivre le maître|Besitzer folgen|Следовать за хозяином|跟随主人|跟隨主人|飼い主についていく|주인 따라가기|Eigenaar volgen
Defend owner|Defender al dueño|Defender o dono|Défendre le maître|Besitzer verteidigen|Защищать хозяина|保护主人|保護主人|飼い主を守る|주인 보호|Eigenaar verdedigen
Sit on command|Sentarse por orden|Sentar sob comando|S’asseoir sur ordre|Auf Befehl sitzen|Садиться по команде|按指令坐下|依指令坐下|指示で座る|명령에 따라 앉기|Op bevel zitten
Feed to heal|Alimentar para curar|Alimentar para curar|Nourrir pour soigner|Zum Heilen füttern|Лечить кормлением|喂食治疗|餵食治療|食べ物で回復|먹이로 치료|Voeren om te genezen
Healing food|Comida curativa|Alimento curativo|Aliment de soin|Heilfutter|Лечебная еда|治疗食物|治療食物|回復用の餌|회복 음식|Genezend voedsel
Health restored|Vida recuperada|Vida recuperada|Santé restaurée|Wiederhergestellte Gesundheit|Восстановленное здоровье|恢复的生命值|恢復的生命值|回復する体力|회복량|Herstelde gezondheid
Breed|Reproducirse|Reproduzir|Se reproduire|Paarung|Размножение|繁殖|繁殖|繁殖|번식|Voortplanten
Breeding food|Comida de reproducción|Alimento para reprodução|Aliment de reproduction|Zuchtfutter|Еда для размножения|繁殖食物|繁殖食物|繁殖用の餌|번식용 먹이|Fokvoer
React to an item|Reaccionar a un objeto|Reagir a um item|Réagir à un objet|Auf Gegenstand reagieren|Реагировать на предмет|响应物品|回應物品|アイテムに反応|아이템에 반응|Op voorwerp reageren
Interaction item|Objeto de interacción|Item de interação|Objet d’interaction|Interaktionsgegenstand|Предмет для взаимодействия|交互物品|互動物品|反応するアイテム|상호작용 아이템|Interactievoorwerp
Expand preview|Ampliar vista|Ampliar prévia|Agrandir l’aperçu|Vorschau vergrößern|Развернуть просмотр|放大预览|放大預覽|プレビューを拡大|미리 보기 확대|Voorbeeld vergroten
Camera|Cámara|Câmera|Caméra|Kamera|Камера|相机|相機|カメラ|카메라|Camera
3D view|Vista 3D|Vista 3D|Vue 3D|3D-Ansicht|Вид 3D|3D 视图|3D 檢視|3D 表示|3D 보기|3D-weergave
Front|Frente|Frente|Face|Vorne|Спереди|正面|正面|正面|정면|Voor
Side|Lado|Lado|Côté|Seite|Сбоку|侧面|側面|側面|측면|Zij
Orbit|Órbita|Órbita|Orbite|Umlauf|Орбита|环绕|環繞|回転|회전|Draaien
Reset view|Restablecer vista|Redefinir vista|Réinitialiser la vue|Ansicht zurücksetzen|Сбросить вид|重置视图|重設檢視|表示をリセット|보기 초기화|Weergave herstellen
Preview notes|Avisos de la vista|Avisos da prévia|Notes d’aperçu|Vorschauhinweise|Замечания к просмотру|预览说明|預覽說明|プレビューの注意点|미리 보기 참고 사항|Voorbeeldnotities
Scene settings|Ajustes de escena|Ajustes da cena|Réglages de la scène|Szeneneinstellungen|Настройки сцены|场景设置|場景設定|シーン設定|장면 설정|Scène-instellingen
Bones and parts|Huesos y partes|Ossos e partes|Os et pièces|Knochen und Teile|Кости и части|骨骼和部件|骨骼與部件|ボーンとパーツ|뼈대 및 부품|Botten en onderdelen
Play|Reproducir|Reproduzir|Lire|Abspielen|Воспроизвести|播放|播放|再生|재생|Afspelen
Loop|Bucle|Repetir|Boucle|Wiederholen|Зациклить|循环|循環|ループ|반복|Herhalen
Playback speed|Velocidad de reproducción|Velocidade de reprodução|Vitesse de lecture|Wiedergabegeschwindigkeit|Скорость воспроизведения|播放速度|播放速度|再生速度|재생 속도|Afspeelsnelheid
Animation time in seconds|Tiempo de animación en segundos|Tempo de animação em segundos|Temps d’animation en secondes|Animationszeit in Sekunden|Время анимации в секундах|动画时间（秒）|動畫時間（秒）|アニメーション時間（秒）|애니메이션 시간(초)|Animatietijd in seconden
Floor grid|Cuadrícula del suelo|Grade do chão|Grille au sol|Bodenraster|Сетка пола|地面网格|地面格線|床のグリッド|바닥 격자|Vloerraster
Light background|Fondo claro|Fundo claro|Fond clair|Heller Hintergrund|Светлый фон|浅色背景|淺色背景|明るい背景|밝은 배경|Lichte achtergrond
Collision box|Caja de colisión|Caixa de colisão|Boîte de collision|Kollisionsbox|Область столкновений|碰撞箱|碰撞箱|当たり判定|충돌 상자|Botsingsvlak
Player height · 1.8 m|Altura del jugador · 1,8 m|Altura do jogador · 1,8 m|Taille du joueur · 1,8 m|Spielergröße · 1,8 m|Рост игрока · 1,8 м|玩家高度 · 1.8 米|玩家高度 · 1.8 公尺|プレイヤーの身長 · 1.8 m|플레이어 키 · 1.8 m|Spelerhoogte · 1,8 m
Bone pivots|Pivotes de los huesos|Pivôs dos ossos|Pivots des os|Knochendrehpunkte|Центры вращения костей|骨骼轴心|骨骼樞紐點|ボーンの回転中心|뼈대 회전축|Draaipunten van botten
Find a bone|Buscar un hueso|Buscar osso|Rechercher un os|Knochen suchen|Найти кость|查找骨骼|尋找骨骼|ボーンを検索|뼈대 찾기|Bot zoeken
All parts hidden|Todas las partes están ocultas|Todas as partes ocultas|Toutes les pièces sont masquées|Alle Teile ausgeblendet|Все части скрыты|已隐藏所有部件|已隱藏所有部件|すべてのパーツが非表示です|모든 부품이 숨겨짐|Alle onderdelen verborgen
Import model, PNG or animations|Importar modelo, PNG o animaciones|Importar modelo, PNG ou animações|Importer modèle, PNG ou animations|Modell, PNG oder Animationen importieren|Импорт модели, PNG или анимаций|导入模型、PNG 或动画|匯入模型、PNG 或動畫|モデル、PNG、アニメーションを取り込む|모델, PNG 또는 애니메이션 가져오기|Model, PNG of animaties importeren
Golem|Gólem|Golem|Golem|Golem|Голем|傀儡|魔像|ゴーレム|골렘|Golem
Geometry|Geometría|Geometria|Géométrie|Geometrie|Геометрия|几何体|幾何體|ジオメトリ|지오메트리|Geometrie
Pending resources|Recursos pendientes|Recursos pendentes|Ressources en attente|Ausstehende Ressourcen|Ожидающие ресурсы|待处理资源|待處理資源|保留中のリソース|대기 중인 리소스|Openstaande bronnen
bones|huesos|ossos|os|Knochen|костей|根骨骼|根骨骼|ボーン|뼈대|botten
cubes|cubos|cubos|cubes|Würfel|кубов|个立方体|個立方體|キューブ|큐브|kubussen
Main texture|Textura principal|Textura principal|Texture principale|Haupttextur|Основная текстура|主纹理|主要材質|メインテクスチャ|기본 텍스처|Hoofdtextuur
Main|Principal|Principal|Principale|Standard|Основная|主要|主要|メイン|기본|Hoofd
Variant|Variante|Variante|Variante|Variante|Вариант|变体|變體|バリエーション|변형|Variant
Add variant|Añadir variante|Adicionar variante|Ajouter une variante|Variante hinzufügen|Добавить вариант|添加变体|新增變體|バリエーションを追加|변형 추가|Variant toevoegen
Remove variant|Quitar variante|Remover variante|Retirer la variante|Variante entfernen|Убрать вариант|移除变体|移除變體|バリエーションを削除|변형 제거|Variant verwijderen
Editing always creates a copy.|Cada edición crea una copia.|A edição sempre cria uma cópia.|Une copie est créée à chaque modification.|Beim Bearbeiten entsteht immer eine Kopie.|При редактировании создаётся копия.|编辑时总会创建副本。|編輯時一律建立副本。|編集すると必ずコピーが作成されます。|편집할 때 항상 복사본이 만들어집니다.|Bewerken maakt altijd een kopie.
Edit a copy|Editar copia|Editar uma cópia|Modifier une copie|Kopie bearbeiten|Изменить копию|编辑副本|編輯副本|コピーを編集|복사본 편집|Kopie bewerken
Brush|Pincel|Pincel|Pinceau|Pinsel|Кисть|画笔|筆刷|ブラシ|브러시|Penseel
Erase|Borrar|Apagar|Effacer|Radieren|Ластик|橡皮擦|橡皮擦|消しゴム|지우개|Gummen
Fill|Rellenar|Preencher|Remplir|Füllen|Заливка|填充|填滿|塗りつぶす|채우기|Vullen
Picker|Cuentagotas|Conta-gotas|Pipette|Pipette|Пипетка|吸管|滴管|スポイト|스포이트|Pipet
Undo stroke|Deshacer trazo|Desfazer traço|Annuler le trait|Strich rückgängig machen|Отменить штрих|撤销笔画|復原筆畫|描画を元に戻す|획 실행 취소|Streek ongedaan maken
Redo stroke|Rehacer trazo|Refazer traço|Rétablir le trait|Strich wiederholen|Повторить штрих|重做笔画|重做筆畫|描画をやり直す|획 다시 실행|Streek opnieuw toepassen
Zoom|Ampliación|Zoom|Zoom|Zoom|Масштаб|缩放|縮放|ズーム|확대/축소|Zoom
Import animation|Importar animación|Importar animação|Importer une animation|Animation importieren|Импорт анимации|导入动画|匯入動畫|アニメーションを取り込む|애니메이션 가져오기|Animatie importeren
Idle|Reposo|Repouso|Repos|Leerlauf|Покой|待机|待機|待機|대기|Rust
Walk|Caminar|Andar|Marcher|Gehen|Ходьба|行走|行走|歩行|걷기|Lopen
Run|Correr|Correr|Courir|Rennen|Бег|奔跑|奔跑|走行|달리기|Rennen
Fly|Volar|Voar|Voler|Fliegen|Полёт|飞行|飛行|飛行|비행|Vliegen
Swim|Nadar|Nadar|Nager|Schwimmen|Плавание|游泳|游泳|泳ぐ|수영|Zwemmen
Still|Inmóvil|Imóvel|Immobile|Stillstehen|Без движения|静止|靜止|静止|정지|Stilstaan
Sit|Sentarse|Sentar|S’asseoir|Sitzen|Сидение|坐下|坐下|座る|앉기|Zitten
Attack|Ataque|Ataque|Attaque|Angriff|Атака|攻击|攻擊|攻撃|공격|Aanval
Hurt|Daño|Dano|Blessure|Verletzung|Получение урона|受伤|受傷|被ダメージ|피해|Schade
Death|Muerte|Morte|Mort|Tod|Смерть|死亡|死亡|死亡|죽음|Dood
Custom overlay|Animación superpuesta|Sobreposição personalizada|Superposition personnalisée|Eigene Überlagerung|Свой слой|自定义叠加|自訂疊加|カスタム重ね合わせ|사용자 지정 오버레이|Eigen bovenlaag
Spawn|Aparición|Aparecimento|Apparition|Erscheinen|Появление|生成|生成|出現|생성|Verschijnen
Particle|Partícula|Partícula|Particule|Partikel|Частица|粒子|粒子|パーティクル|입자|Deeltje
Listen|Escuchar|Ouvir|Écouter|Anhören|Прослушать|试听|試聽|試聴|듣기|Beluisteren
Search project resources|Buscar recursos del proyecto|Buscar recursos do projeto|Rechercher des ressources du projet|Projektressourcen suchen|Искать ресурсы проекта|搜索项目资源|搜尋專案資源|プロジェクトのリソースを検索|프로젝트 리소스 검색|Projectbronnen zoeken
Enable spawn egg|Activar huevo generador|Ativar ovo gerador|Activer l’œuf d’apparition|Spawn-Ei aktivieren|Включить яйцо призыва|启用刷怪蛋|啟用生怪蛋|スポーンエッグを有効化|생성 알 사용|Spawnei inschakelen
Egg name|Nombre del huevo|Nome do ovo|Nom de l’œuf|Name des Eis|Название яйца|蛋的名称|蛋的名稱|卵の名前|알 이름|Naam van ei
Egg preview|Vista del huevo|Prévia do ovo|Aperçu de l’œuf|Ei-Vorschau|Просмотр яйца|蛋预览|蛋預覽|卵のプレビュー|알 미리 보기|Voorbeeld van ei
Approximate color preview|Muestra aproximada de colores|Prévia aproximada das cores|Aperçu approximatif des couleurs|Ungefähre Farbvorschau|Примерные цвета|近似颜色预览|近似顏色預覽|おおよその色見本|대략적인 색상 미리 보기|Globaal kleurvoorbeeld
Base color|Color de base|Cor de base|Couleur de base|Grundfarbe|Основной цвет|底色|底色|ベース色|기본 색상|Basiskleur
Spot color|Color de las manchas|Cor das manchas|Couleur des taches|Fleckenfarbe|Цвет пятен|斑点颜色|斑點顏色|模様の色|반점 색상|Kleur van vlekken
Use colors|Usar colores|Usar cores|Utiliser des couleurs|Farben verwenden|Использовать цвета|使用颜色|使用顏色|色を使う|색상 사용|Kleuren gebruiken
Item atlas|Atlas de objetos|Atlas de itens|Atlas des objets|Gegenstandsatlas|Атлас предметов|物品图集|物品圖集|アイテムアトラス|아이템 아틀라스|Voorwerpenatlas
Import egg PNG|Importar PNG del huevo|Importar PNG do ovo|Importer un PNG pour l’œuf|Ei-PNG importieren|Импорт PNG яйца|导入蛋 PNG|匯入蛋 PNG|卵の PNG を取り込む|알 PNG 가져오기|PNG voor ei importeren
Brisa · Idle|Brisa · Reposo|Brisa · Repouso|Brisa · Repos|Brisa · Leerlauf|Brisa · Покой|Brisa · 待机|Brisa · 待機|Brisa · 待機|Brisa · 대기|Brisa · Rust
Brisa · Walk|Brisa · Caminar|Brisa · Andar|Brisa · Marcher|Brisa · Gehen|Brisa · Ходьба|Brisa · 行走|Brisa · 行走|Brisa · 歩行|Brisa · 걷기|Brisa · Lopen
Golem · March|Gólem · Marcha|Golem · Marcha|Golem · Marche|Golem · Marsch|Голем · Марш|傀儡 · 行进|魔像 · 行進|ゴーレム · 行進|골렘 · 행진|Golem · Mars
Keep a local draft and close Entity Designer?|¿Conservar un borrador local y cerrar Entity Designer?|Manter um rascunho local e fechar o Entity Designer?|Conserver un brouillon local et fermer Entity Designer ?|Lokalen Entwurf behalten und Entity Designer schließen?|Сохранить черновик на устройстве и закрыть Entity Designer?|保留本地草稿并关闭 Entity Designer？|保留本機草稿並關閉 Entity Designer？|下書きを端末に保存して Entity Designer を閉じますか？|로컬 초안을 유지하고 Entity Designer를 닫을까요?|Lokaal concept bewaren en Entity Designer sluiten?
Discard the earlier draft to begin a new edit?|¿Descartar el borrador anterior para comenzar otra edición?|Descartar o rascunho anterior para iniciar outra edição?|Abandonner le brouillon précédent pour commencer une nouvelle modification ?|Vorherigen Entwurf verwerfen und neu beginnen?|Удалить предыдущий черновик и начать заново?|丢弃旧草稿并开始新的编辑？|捨棄先前的草稿並重新編輯？|以前の下書きを破棄して新しい編集を始めますか？|이전 초안을 버리고 새로 편집할까요?|Vorig concept verwijderen en opnieuw beginnen?
Restore files from the last Entity Designer backup?|¿Restaurar los archivos de la última copia de Entity Designer?|Restaurar os arquivos do último backup do Entity Designer?|Restaurer les fichiers de la dernière sauvegarde d’Entity Designer ?|Dateien aus der letzten Sicherung von Entity Designer wiederherstellen?|Восстановить файлы из последней резервной копии Entity Designer?|从上次 Entity Designer 备份恢复文件？|從上次 Entity Designer 備份還原檔案？|Entity Designer の最新のバックアップからファイルを復元しますか？|최근 Entity Designer 백업에서 파일을 복원할까요?|Bestanden uit de laatste back-up van Entity Designer herstellen?
`;
for(const line of catalog.trim().split('\n')){
 const cells=line.split('|');
 terms.set(cells[0],cells);
}
globalThis.SBEntityText=(en,es)=>{
 const code=globalThis.BridgeLocale?.code;
 if(code==='en'||!code)return en;
 if(code==='es'&&es)return es;
 const key=en.trim(),value=terms.get(key)?.[languages.indexOf(code)];
 if(value)return en.replace(key,()=>value);
 return globalThis.SuperiorBedrock?.translate?.(en,es??en)??en;
};
})();
