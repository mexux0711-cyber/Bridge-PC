// Superior Bridge · IMe and hirxs · GPL-3.0
// On-demand Entity Designer vocabulary. Common controls follow UI Designer.
// The caller supplies Spanish so context-specific wording stays intact.
(() => {
'use strict';
const languages=['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl'];
const terms=new Map();
const catalog=`
Two keys would land at the same time. Move them separately.|Dos claves coincidirían en el mismo instante. Muévelas por separado.|Dois quadros ficariam no mesmo instante. Mova-os separadamente.|Deux clés tomberaient au même instant. Déplacez-les séparément.|Zwei Schlüsselbilder lägen auf demselben Zeitpunkt. Verschiebe sie einzeln.|Два ключа попадут в один момент. Переместите их по отдельности.|两个关键帧的时间将重合。请分别移动。|兩個關鍵影格的時間將重疊。請分別移動。|2 つのキーが同じ時刻に重なります。別々に移動してください。|두 키가 같은 시간에 겹칩니다. 따로 이동하세요.|Twee sleutels zouden samenvallen. Verplaats ze apart.
Nearby keys · choose one to edit|Claves cercanas · elige una para editar|Quadros próximos · escolha um para editar|Clés proches · choisissez celle à modifier|Nahe Schlüsselbilder · eines zum Bearbeiten auswählen|Близкие ключи · выберите для правки|相邻关键帧 · 选择要编辑的一帧|相鄰關鍵影格 · 選擇要編輯的一格|近接したキー · 編集するキーを選択|인접한 키 · 편집할 키 선택|Nabije sleutels · kies er een om te bewerken
This bone rotates relative to the entity. Edit its rotation in code. Position and scale are separate.|Este hueso gira respecto a la entidad. Edita la rotación en código. La posición y la escala son independientes.|Este osso gira em relação à entidade. Edite a rotação no código. Posição e escala são independentes.|La rotation de cet os est relative à l’entité. Modifiez-la dans le code. Position et échelle restent indépendantes.|Dieser Knochen dreht sich relativ zur Entität. Ändere die Drehung im Code. Position und Skalierung sind unabhängig.|Кость вращается относительно сущности. Измените вращение в коде. Положение и масштаб независимы.|此骨骼相对实体旋转。请在代码中编辑旋转。位置和缩放独立设置。|此骨骼相對實體旋轉。請在程式碼中編輯旋轉。位置和縮放可獨立設定。|このボーンはエンティティを基準に回転します。回転はコードで編集してください。位置と拡大率は独立しています。|이 뼈는 개체를 기준으로 회전합니다. 회전은 코드에서 편집하세요. 위치와 크기는 별개입니다.|Dit bot draait ten opzichte van de entiteit. Bewerk de rotatie in de code. Positie en schaal staan hier los van.
Already used by|Ya se usa en|Já usado em|Déjà utilisé pour|Bereits verwendet für|Уже используется в|已用于|已用於|使用中の動作|이미 사용 중인 동작|Al gebruikt voor
This clip could play twice. Choose another clip or save without assigning.|Si la superpones, puede reproducirse dos veces. Elige otra animación o guarda sin asignar.|A animação pode tocar duas vezes. Escolha outra ou salve sem atribuir.|Cette animation pourrait être lue deux fois. Choisissez-en une autre ou enregistrez sans affecter.|Der Clip könnte doppelt laufen. Wähle einen anderen oder speichere ohne Zuweisung.|Анимация может проиграться дважды. Выберите другую или сохраните без назначения.|此动画可能播放两次。请另选动画或保存但不分配。|此動畫可能播放兩次。請另選動畫或儲存但不指派。|二重に再生される可能性があります。別のクリップを選ぶか、割り当てずに保存してください。|이 클립이 두 번 재생될 수 있습니다. 다른 클립을 선택하거나 할당하지 않고 저장하세요.|Deze clip kan dubbel afspelen. Kies een andere clip of sla op zonder toewijzing.
This would play the clip twice. Choose a different action or save without assigning.|La animación se reproduciría dos veces. Elige otra acción o guarda sin asignar.|A animação tocaria duas vezes. Escolha outra ação ou salve sem atribuir.|L’animation serait lue deux fois. Choisissez une autre action ou enregistrez sans affecter.|Die Animation würde doppelt laufen. Wähle eine andere Aktion oder speichere ohne Zuweisung.|Анимация будет воспроизводиться дважды. Выберите другое действие или сохраните без назначения.|动画将播放两次。请选择其他动作或保存但不分配。|動畫將播放兩次。請選擇其他動作或儲存但不指派。|クリップが二重に再生されます。他の動作を選ぶか、割り当てずに保存してください。|클립이 두 번 재생됩니다. 다른 동작을 선택하거나 할당하지 않고 저장하세요.|De clip zou dubbel afspelen. Kies een andere actie of sla zonder toewijzing op.
This action has no single verified trigger. Save without assigning and review the client controller in code.|Esta acción no tiene un único activador verificado. Guarda sin asignar y revisa el controlador cliente en código.|Não há um gatilho único confirmado para esta ação. Salve sem atribuir e revise o controlador do cliente no código.|Aucun déclencheur unique confirmé pour cette action. Enregistrez sans affecter et vérifiez le contrôleur client dans le code.|Kein eindeutiger bestätigter Auslöser für diese Aktion. Speichere ohne Zuweisung und prüfe den Client-Controller im Code.|Для этого действия нет однозначного проверенного условия. Сохраните без назначения и проверьте код контроллера клиента.|此动作缺少唯一且经过验证的触发条件。请保存但不分配，并在代码中检查客户端控制器。|此動作缺少唯一且經過驗證的觸發條件。請儲存但不指派，並在程式碼中檢查用戶端控制器。|この動作のトリガーを一つに特定できません。割り当てずに保存し、コードでクライアントのコントローラーを確認してください。|동작의 트리거를 하나로 확정할 수 없습니다. 할당하지 않고 저장한 뒤 코드에서 클라이언트 컨트롤러를 확인하세요.|Er is geen unieke bevestigde trigger voor deze actie. Sla zonder toewijzing op en controleer de clientcontroller in de code.
model units|unidades del modelo|unidades do modelo|unités du modèle|Modelleinheiten|единицы модели|模型单位|模型單位|モデル単位|모델 단위|modeleenheden
Shorten and remove these keys? Cancel to keep the current duration.|¿Acortar y eliminar estas claves? Cancela para conservar la duración.|Encurtar e remover estas chaves? Cancele para manter a duração atual.|Raccourcir et supprimer ces clés ? Annulez pour garder la durée actuelle.|Kürzen und diese Schlüsselbilder löschen? Abbrechen behält die Dauer bei.|Сократить и удалить эти ключи? Отмените, чтобы сохранить текущую длительность.|要缩短时长并删除这些关键帧吗？取消可保留当前时长。|要縮短長度並刪除這些關鍵影格嗎？取消可保留目前長度。|短くしてこれらのキーを削除しますか？キャンセルすると現在の長さが維持されます。|길이를 줄이고 이 키를 삭제할까요? 취소하면 현재 길이를 유지합니다.|Inkorten en deze sleutels verwijderen? Annuleer om de huidige duur te behouden.
Replace occupied keys?|¿Reemplazar las claves ocupadas?|Substituir as chaves existentes?|Remplacer les clés existantes ?|Vorhandene Schlüsselbilder ersetzen?|Заменить существующие ключи?|替换已有关键帧？|取代現有關鍵影格？|既存のキーを置き換えますか？|기존 키를 바꿀까요?|Bestaande sleutels vervangen?
Skip custom tracks?|¿Omitir pistas personalizadas?|Ignorar faixas personalizadas?|Ignorer les pistes personnalisées ?|Eigene Spuren überspringen?|Пропустить особые дорожки?|跳过自定义轨道？|略過自訂軌道？|カスタムトラックをスキップしますか？|사용자 지정 트랙을 건너뛸까요?|Eigen tracks overslaan?
Edit the original for every user of this clip?|¿Editar el original para todos los que usan esta animación?|Editar o original em todos os usos desta animação?|Modifier l’original partout où cette animation est utilisée ?|Das Original für alle Verwendungen dieser Animation ändern?|Изменить оригинал везде, где используется эта анимация?|要更改所有引用此动画的原始片段吗？|要變更所有參照此動畫的原始片段嗎？|このクリップを使用するすべての箇所で元のデータを編集しますか？|이 클립을 사용하는 모든 곳에 대해 원본을 수정할까요?|Het origineel wijzigen op alle plaatsen waar deze clip wordt gebruikt?
Discard these clip edits and go back? Review & save keeps them.|¿Descartar estos cambios y volver? Revisar y guardar los conserva.|Descartar as alterações e voltar? Para mantê-las, use Revisar e salvar.|Abandonner les modifications et revenir ? Vérifier et enregistrer les conserve.|Änderungen verwerfen und zurückkehren? Mit „Prüfen und speichern“ bleiben sie erhalten.|Отменить изменения и вернуться? Чтобы сохранить их, выберите «Проверить и сохранить».|要放弃动画更改并返回吗？选择“检查并保存”可保留更改。|要捨棄動畫變更並返回嗎？選擇「檢查並儲存」可保留變更。|クリップの編集内容を破棄して戻りますか？「確認して保存」で保持できます。|클립 변경 사항을 버리고 돌아갈까요? 검토 및 저장으로 유지할 수 있습니다.|Wijzigingen verwerpen en teruggaan? Kies Controleren en opslaan om ze te behouden.
Clip unavailable|Animación no disponible|Animação indisponível|Animation indisponible|Animation nicht verfügbar|Анимация недоступна|动画不可用|動畫無法使用|クリップを利用できません|클립을 사용할 수 없음|Clip niet beschikbaar
Rotate|Girar|Girar|Pivoter|Drehen|Повернуть|旋转|旋轉|回転|회전|Draaien
Move|Mover|Mover|Déplacer|Verschieben|Переместить|移动|移動|移動|이동|Verplaatsen
A selected key uses custom data. Open the file in code.|Una clave seleccionada usa datos personalizados. Abre el archivo en código.|Um quadro-chave selecionado usa dados personalizados. Abra o arquivo no editor de código.|Une clé sélectionnée utilise des données personnalisées. Ouvrez le fichier dans le code.|Ein gewähltes Schlüsselbild enthält eigene Daten. Öffne die Datei im Code-Editor.|Выбранный ключ содержит особые данные. Откройте файл в редакторе кода.|选中的关键帧使用了自定义数据。请在代码编辑器中打开文件。|選取的關鍵影格使用自訂資料。請在程式碼編輯器中開啟檔案。|選択したキーにはカスタムデータがあります。コードエディターでファイルを開いてください。|선택한 키에 사용자 지정 데이터가 있습니다. 코드 편집기에서 파일을 여세요.|Een geselecteerd sleutelframe bevat eigen gegevens. Open het bestand in de code-editor.
The selection falls outside the clip. Increase the duration first.|La selección queda fuera de la animación. Aumenta primero la duración.|A seleção está fora da animação. Primeiro aumente a duração.|La sélection dépasse l’animation. Augmentez d’abord sa durée.|Die Auswahl reicht über die Animation hinaus. Verlängere zuerst die Dauer.|Выделение выходит за пределы анимации. Сначала увеличьте её длительность.|所选范围超出了动画片段。请先延长时长。|選取範圍超出動畫片段。請先延長時間。|選択範囲がクリップを超えています。先に長さを延ばしてください。|선택 영역이 클립을 벗어납니다. 먼저 재생 시간을 늘리세요.|De selectie valt buiten de clip. Verleng eerst de duur.
Check the selection and destination.|Revisa la selección y el destino.|Confira a seleção e o destino.|Vérifiez la sélection et la destination.|Prüfe die Auswahl und das Ziel.|Проверьте выделение и место назначения.|请检查选择范围和目标位置。|請檢查選取範圍和目的地。|選択範囲と移動先を確認してください。|선택 영역과 대상을 확인하세요.|Controleer de selectie en de bestemming.
Back to animations|Volver a animaciones|Voltar às animações|Retour aux animations|Zurück zu Animationen|Назад к анимациям|返回动画|返回動畫|アニメーションに戻る|애니메이션으로 돌아가기|Terug naar animaties
Search|Buscar|Buscar|Rechercher|Suchen|Поиск|搜索|搜尋|検索|검색|Zoeken
Animated bones|Huesos animados|Ossos animados|Os animés|Animierte Knochen|Кости с анимацией|有动画的骨骼|有動畫的骨骼|動くボーン|움직이는 뼈대|Geanimeerde botten
Limit to axis|Limitar al eje|Restringir ao eixo|Limiter à l’axe|Auf Achse beschränken|Ограничить осью|限制到轴|限制軸向|軸を制限|축 제한|Beperken tot as
All axes|Todos los ejes|Todos os eixos|Tous les axes|Alle Achsen|Все оси|所有轴|所有軸|すべての軸|모든 축|Alle assen
Fine|Precisión|Ajuste fino|Réglage fin|Fein|Точно|微调|微調|微調整|미세 조정|Fijn
Key side|Lado de clave|Lado da chave|Côté de la clé|Schlüsselseite|Сторона ключа|关键帧取值|關鍵影格取值|キーの前後|키 기준|Zijde van sleutel
Before|Antes|Antes|Avant|Vorher|До|之前|之前|直前|이전|Voor
After|Después|Depois|Après|Nachher|После|之后|之後|直後|이후|Na
Auto key|Crear claves al mover|Chaves automáticas|Clés automatiques|Auto-Key|Автоключ|自动关键帧|自動建立關鍵影格|自動キー|자동 키|Automatische sleutels
Save pose|Guardar pose|Salvar pose|Enregistrer la pose|Pose speichern|Сохранить позу|保存姿势|儲存姿勢|ポーズを保存|포즈 저장|Houding opslaan
Reset channel|Restaurar canal|Redefinir canal|Réinitialiser le canal|Kanal zurücksetzen|Сбросить канал|重置通道|重設通道|チャンネルをリセット|채널 초기화|Kanaal herstellen
Reset pose|Restaurar pose|Redefinir pose|Réinitialiser la pose|Pose zurücksetzen|Сбросить позу|重置姿势|重設姿勢|ポーズをリセット|포즈 초기화|Houding herstellen
Duration (s)|Duración (s)|Duração (s)|Durée (s)|Dauer (s)|Длительность (с)|时长（秒）|長度（秒）|長さ（秒）|길이(초)|Duur (s)
Loop in Minecraft|Repetir en Minecraft|Repetir no Minecraft|Boucle dans Minecraft|In Minecraft wiederholen|Повтор в Minecraft|在 Minecraft 中循环|在 Minecraft 中循環|Minecraft でループ|Minecraft에서 반복|Herhalen in Minecraft
Show all tracks|Mostrar todas las pistas|Mostrar todas as faixas|Afficher toutes les pistes|Alle Spuren zeigen|Все дорожки|显示所有轨道|顯示所有軌道|全トラックを表示|모든 트랙 표시|Alle tracks tonen
Name & destination|Nombre y destino|Nome e destino|Nom et destination|Name und Ziel|Имя и путь|名称和目标|名稱和目的地|名前と保存先|이름 및 대상|Naam en bestemming
Independent copy|Copia independiente|Cópia independente|Copie indépendante|Unabhängige Kopie|Независимая копия|独立副本|獨立副本|独立したコピー|독립 복사본|Onafhankelijke kopie
File|Archivo|Arquivo|Fichier|Datei|Файл|文件|檔案|ファイル|파일|Bestand
Open code|Abrir código|Abrir código|Ouvrir le code|Code öffnen|Открыть код|打开代码|開啟程式碼|コードを開く|코드 열기|Code openen
Reset layout|Restaurar vista|Restaurar layout|Rétablir la disposition|Ansicht zurücksetzen|Сбросить раскладку|重置布局|重設版面配置|レイアウトをリセット|레이아웃 초기화|Indeling herstellen
Isolated preview. Minecraft controls blending, timing and effects.|Vista aislada. Minecraft controla la mezcla, el reloj y los efectos.|Prévia isolada. O Minecraft controla a mistura, o tempo e os efeitos.|Aperçu isolé. Minecraft gère le mélange, le temps et les effets.|Einzelvorschau. Minecraft steuert Mischung, Timing und Effekte.|Отдельный просмотр. Смешивание, время и эффекты задаёт Minecraft.|单独预览。混合、时间和效果由 Minecraft 控制。|獨立預覽。混合、時間和效果由 Minecraft 控制。|単独プレビューです。合成、タイミング、効果は Minecraft で制御されます。|단독 미리보기입니다. 혼합, 타이밍 및 효과는 Minecraft가 제어합니다.|Afzonderlijk voorbeeld. Minecraft regelt menging, timing en effecten.
Use for|Usar en|Usar em|Utiliser pour|Verwenden für|Использовать для|用于|用於|割り当て先|사용 대상|Gebruiken voor
Save unassigned|Guardar sin asignar|Salvar sem atribuir|Enregistrer sans affecter|Ohne Zuweisung speichern|Сохранить без назначения|保存但不分配|儲存但不指派|割り当てずに保存|할당하지 않고 저장|Zonder toewijzing opslaan
Replace key|Reemplazar clave|Substituir chave|Remplacer la clé|Schlüsselbild ersetzen|Заменить ключ|替换关键帧|取代關鍵影格|キーを置換|키 바꾸기|Sleutel vervangen
Add key|Añadir clave|Adicionar chave|Ajouter une clé|Schlüsselbild hinzufügen|Добавить ключ|添加关键帧|新增關鍵影格|キーを追加|키 추가|Sleutel toevoegen
Missing bone in this model.|Falta el hueso en este modelo.|O osso não existe neste modelo.|Cet os est absent du modèle.|Dieser Knochen fehlt im Modell.|В модели нет этой кости.|此模型缺少该骨骼。|此模型缺少該骨骼。|モデルにこのボーンがありません。|모델에 이 뼈대가 없습니다.|Dit bot ontbreekt in het model.
Custom track. Only supported numeric keys can change. Preview is approximate.|Pista personalizada. Solo se editan claves numéricas compatibles. La vista es aproximada.|Faixa personalizada. Apenas chaves numéricas compatíveis são editáveis. A prévia é aproximada.|Piste personnalisée. Seules les clés numériques compatibles sont modifiables. Aperçu approximatif.|Eigene Spur. Nur unterstützte Zahlenschlüssel lassen sich ändern. Die Vorschau ist angenähert.|Особая дорожка. Можно менять лишь поддерживаемые числовые ключи. Просмотр приблизительный.|自定义轨道。仅可编辑支持的数值关键帧。预览仅供参考。|自訂軌道。只能編輯支援的數值關鍵影格。預覽僅供參考。|カスタムトラックです。対応する数値キーだけ編集できます。プレビューは概算です。|사용자 지정 트랙입니다. 지원되는 숫자 키만 변경할 수 있습니다. 미리보기는 근사치입니다.|Eigen track. Alleen ondersteunde numerieke sleutels zijn bewerkbaar. Het voorbeeld is een benadering.
Choose a copy to change the name or destination.|Elige una copia para cambiar el nombre o el destino.|Escolha uma cópia para alterar o nome ou destino.|Choisissez une copie pour modifier le nom ou la destination.|Wähle eine Kopie, um Namen oder Ziel zu ändern.|Чтобы изменить имя или путь, выберите копию.|如需更改名称或目标，请选择副本。|若要變更名稱或目的地，請選擇副本。|名前または保存先を変えるにはコピーを選択してください。|이름이나 대상을 변경하려면 복사본을 선택하세요.|Kies een kopie om de naam of bestemming te wijzigen.
Choose a PNG in Model to see the texture.|Elige un PNG en Modelo para ver la textura.|Escolha um PNG em Modelo para ver a textura.|Choisissez un PNG dans Modèle pour voir la texture.|Wähle unter Modell eine PNG-Datei für die Textur aus.|Чтобы увидеть текстуру, выберите PNG в разделе «Модель».|在“模型”中选择 PNG 以查看纹理。|在「模型」中選擇 PNG 以查看材質。|テクスチャを表示するには「モデル」で PNG を選択してください。|텍스처를 보려면 모델에서 PNG를 선택하세요.|Kies een PNG bij Model om de textuur te zien.
Files changed. Save a new copy.|Los archivos cambiaron. Guarda una copia nueva.|Os arquivos mudaram. Salve uma nova cópia.|Les fichiers ont changé. Enregistrez une nouvelle copie.|Dateien geändert. Speichere eine neue Kopie.|Файлы изменились. Сохраните новую копию.|文件已更改。请保存新副本。|檔案已變更。請儲存新副本。|ファイルが変更されました。新しいコピーを保存してください。|파일이 변경되었습니다. 새 복사본을 저장하세요.|Bestanden gewijzigd. Sla een nieuwe kopie op.
Preset. A new file will be created.|Preajuste. Se creará un archivo nuevo.|Predefinição. Um novo arquivo será criado.|Préréglage. Un nouveau fichier sera créé.|Vorlage. Eine neue Datei wird erstellt.|Шаблон. Будет создан новый файл.|预设。将创建新文件。|預設集。將建立新檔案。|プリセットです。新しいファイルを作成します。|프리셋입니다. 새 파일이 만들어집니다.|Voorinstelling. Er wordt een nieuw bestand gemaakt.
Shared or uncertain usage. A copy protects other actions.|Uso compartido o incierto. Una copia protege las demás acciones.|Uso compartilhado ou incerto. Uma cópia protege as outras ações.|Usage partagé ou incertain. Une copie protège les autres actions.|Geteilte oder unklare Nutzung. Eine Kopie schützt andere Aktionen.|Использование общее или неизвестно. Копия защитит другие действия.|可能由多个动作共用。创建副本可保护其他动作。|可能由多個動作共用。建立副本可保護其他動作。|共有中または用途不明です。コピーを使うと他の動作を保護できます。|공유 중이거나 용도가 불확실합니다. 복사본으로 다른 동작을 보호하세요.|Gedeeld of onzeker gebruik. Een kopie beschermt andere acties.
Extra clip data is preserved. Preview uses clip seconds.|Los datos adicionales se conservan. La vista usa segundos de la animación.|Os dados extras são mantidos. A prévia usa os segundos da animação.|Les données supplémentaires sont préservées. L’aperçu utilise le temps du clip en secondes.|Zusatzdaten bleiben erhalten. Die Vorschau nutzt die Sekunden der Animation.|Дополнительные данные сохраняются. В просмотре используется время анимации в секундах.|将保留额外数据。预览使用片段的秒数。|會保留額外資料。預覽使用片段的秒數。|追加データは保持されます。プレビューはクリップの秒数を使用します。|추가 데이터는 보존됩니다. 미리보기는 클립의 초 단위 시간을 사용합니다.|Extra gegevens blijven behouden. Het voorbeeld gebruikt de seconden van de clip.
Temporary pose|Pose temporal|Pose temporária|Pose temporaire|Temporäre Pose|Временная поза|临时姿势|暫時姿勢|一時ポーズ|임시 포즈|Tijdelijke houding
Save or discard the temporary pose first.|Guarda o descarta la pose temporal primero.|Primeiro salve ou descarte a pose temporária.|Enregistrez ou abandonnez d’abord la pose temporaire.|Speichere oder verwirf zuerst die temporäre Pose.|Сначала сохраните или отмените временную позу.|请先保存或放弃临时姿势。|請先儲存或捨棄暫時姿勢。|先に一時ポーズを保存または破棄してください。|먼저 임시 포즈를 저장하거나 버리세요.|Sla de tijdelijke houding eerst op of verwerp deze.
Enter a valid number.|Escribe un número válido.|Digite um número válido.|Saisissez un nombre valide.|Gib eine gültige Zahl ein.|Введите допустимое число.|请输入有效数字。|請輸入有效數字。|有効な数値を入力してください。|올바른 숫자를 입력하세요.|Voer een geldig getal in.
Choose a positive duration up to 24 hours.|Elige una duración positiva de hasta 24 horas.|Escolha uma duração positiva de até 24 horas.|Choisissez une durée positive de 24 heures maximum.|Wähle eine positive Dauer bis zu 24 Stunden.|Укажите длительность больше нуля и до 24 часов.|请选择大于零且不超过 24 小时的时长。|請選擇大於零且不超過 24 小時的長度。|0 より長く 24 時間以内の長さを選択してください。|0보다 크고 24시간 이하인 길이를 선택하세요.|Kies een positieve duur van maximaal 24 uur.
Events extend beyond this time. Keep at least|Hay eventos posteriores. Conserva al menos|Há eventos posteriores. Mantenha pelo menos|Des événements suivent. Conservez au minimum|Spätere Ereignisse vorhanden. Mindestdauer|Есть более поздние события. Минимальная длительность|后面还有事件。请至少保留|後面還有事件。請至少保留|後にイベントがあります。必要な最短時間|이후 이벤트가 있습니다. 필요한 최소 시간|Er zijn latere gebeurtenissen. Bewaar minstens
Add a key first.|Añade una clave primero.|Adicione uma chave primeiro.|Ajoutez d’abord une clé.|Füge zuerst ein Schlüsselbild hinzu.|Сначала добавьте ключ.|请先添加关键帧。|請先新增關鍵影格。|先にキーを追加してください。|먼저 키를 추가하세요.|Voeg eerst een sleutel toe.
Pose copied|Pose copiada|Pose copiada|Pose copiée|Pose kopiert|Поза скопирована|姿势已复制|姿勢已複製|ポーズをコピーしました|포즈 복사됨|Houding gekopieerd
Copy keys first.|Primero copia claves.|Copie as chaves primeiro.|Copiez d’abord des clés.|Kopiere zuerst Schlüsselbilder.|Сначала скопируйте ключи.|请先复制关键帧。|請先複製關鍵影格。|先にキーをコピーしてください。|먼저 키를 복사하세요.|Kopieer eerst sleutels.
Select a diamond first.|Selecciona primero un rombo.|Selecione um losango primeiro.|Sélectionnez d’abord un losange.|Wähle zuerst eine Raute.|Сначала выберите ромб.|请先选择菱形标记。|請先選擇菱形標記。|先にひし形を選択してください。|먼저 마름모를 선택하세요.|Selecteer eerst een ruit.
Copied|Copiadas|Copiado|Copié|Kopiert|Скопировано|已复制|已複製|コピーしました|복사됨|Gekopieerd
Touch the head or choose a similar bone in Bones.|Toca la cabeza o elige un hueso equivalente en Huesos.|Toque na cabeça ou escolha um osso semelhante em Ossos.|Touchez la tête ou choisissez un os similaire dans Os.|Tippe auf den Kopf oder wähle unter Knochen einen ähnlichen Knochen.|Коснитесь головы или выберите похожую кость в разделе «Кости».|点按头部或在“骨骼”中选择类似的骨骼。|點選頭部或在「骨骼」中選擇類似的骨骼。|頭をタップするか、「ボーン」で同様のボーンを選択してください。|머리를 누르거나 뼈대에서 비슷한 뼈대를 선택하세요.|Tik op het hoofd of kies een vergelijkbaar bot onder Botten.
Set the resting rotation at 0 s.|Fija la rotación de reposo en 0 s.|Fixe a rotação de repouso em 0 s.|Fixez la rotation au repos à 0 s.|Lege die Ruhedrehung bei 0 s fest.|Задайте исходный поворот в 0 с.|在 0 秒处设置静止旋转角度。|在 0 秒處設定靜止旋轉角度。|0 秒で静止時の回転を設定してください。|0초에서 기본 회전을 설정하세요.|Stel de rustrotatie in op 0 s.
At 0.50 s, turn Y to 20° using the ring or field.|En 0,50 s gira Y a 20° con el aro o el campo.|Em 0,50 s, gire Y para 20° com o anel ou o campo.|À 0,50 s, réglez Y sur 20° avec l’anneau ou le champ.|Stelle Y bei 0,50 s per Ring oder Eingabefeld auf 20°.|На 0,50 с задайте 20° по Y кольцом или в поле.|在 0.50 秒处用圆环或输入框将 Y 轴旋转设为 20°。|在 0.50 秒處用圓環或輸入框將 Y 軸旋轉設為 20°。|0.50 秒でリングか入力欄を使い、Y を 20° にしてください。|0.50초에서 링이나 입력란을 사용해 Y를 20°로 설정하세요.|Zet Y op 0,50 s met de ring of het veld op 20°.
Copy the first pose to 1 s and preview the loop.|Copia la pose inicial en 1 s y reproduce el bucle.|Copie a pose inicial para 1 s e veja o ciclo.|Copiez la pose initiale à 1 s et prévisualisez la boucle.|Kopiere die erste Pose zu 1 s und spiele die Schleife ab.|Скопируйте первую позу на 1 с и просмотрите цикл.|将初始姿势复制到 1 秒处并预览循环。|將起始姿勢複製到 1 秒處並預覽循環。|最初のポーズを 1 秒にコピーしてループを確認します。|첫 포즈를 1초에 복사하고 반복 재생을 확인하세요.|Kopieer de eerste houding naar 1 s en bekijk de lus.
Choose Idle and review the files below.|Elige Reposo y revisa los archivos abajo.|Escolha Repouso e revise os arquivos abaixo.|Choisissez Repos et vérifiez les fichiers ci-dessous.|Wähle Leerlauf und prüfe die Dateien unten.|Выберите «Покой» и проверьте файлы ниже.|选择“待机”并检查下方文件。|選擇「待機」並檢查下方檔案。|「待機」を選び、下のファイルを確認してください。|대기를 선택하고 아래 파일을 검토하세요.|Kies Rust en controleer de bestanden hieronder.
Next|Siguiente|Avançar|Suivant|Weiter|Далее|下一步|下一步|次へ|다음|Volgende
Set first key|Fijar primera clave|Definir primeira chave|Fixer la première clé|Erstes Schlüsselbild setzen|Задать первый ключ|设置首个关键帧|設定第一個關鍵影格|最初のキーを設定|첫 키 설정|Eerste sleutel instellen
Set 20°|Fijar 20°|Fixar 20°|Régler sur 20°|20° einstellen|Задать 20°|设为 20°|設為 20°|20° に設定|20° 설정|Instellen op 20°
Use for idle|Usar en reposo|Usar em repouso|Utiliser au repos|Für Leerlauf verwenden|Для состояния покоя|用于待机|用於待機|待機時に使用|대기에 사용|Voor rust gebruiken
Set duration to 1 s first.|Primero ajusta la duración a 1 s.|Primeiro ajuste a duração para 1 s.|Réglez d’abord la durée sur 1 s.|Stelle die Dauer zuerst auf 1 s.|Сначала задайте длительность 1 с.|请先将时长设为 1 秒。|請先將長度設為 1 秒。|先に長さを 1 秒に設定してください。|먼저 길이를 1초로 설정하세요.|Stel eerst de duur in op 1 s.
Exit guide|Salir de la guía|Sair do guia|Quitter le guide|Anleitung verlassen|Выйти из руководства|退出引导|結束導覽|ガイドを終了|가이드 종료|Gids sluiten
The editor shows key times in seconds. The custom clock runs in Minecraft.|El editor muestra las claves en segundos. El reloj personalizado se aplica en Minecraft.|O editor mostra os tempos dos quadros-chave em segundos. O relógio personalizado funciona no Minecraft.|L’éditeur affiche les temps des clés en secondes. L’horloge personnalisée fonctionne dans Minecraft.|Der Editor zeigt die Zeitpunkte der Schlüsselbilder in Sekunden an. Die eigene Zeitsteuerung gilt in Minecraft.|Редактор показывает время ключевых кадров в секундах. Пользовательский отсчёт времени действует в Minecraft.|编辑器以秒显示关键帧时间。自定义时钟在 Minecraft 中运行。|編輯器以秒顯示關鍵影格時間。自訂時鐘在 Minecraft 中執行。|エディターではキーの時刻を秒で表示します。カスタムクロックは Minecraft 内で動作します。|편집기에서는 키 시간을 초 단위로 표시합니다. 사용자 지정 시계는 Minecraft에서 작동합니다.|De editor toont de tijd van sleutelframes in seconden. De eigen klok werkt in Minecraft.
Choose a model with bones in Model first.|Primero elige un modelo con huesos en Modelo.|Primeiro escolha um modelo com ossos em Modelo.|Dans Modèle, choisissez d’abord un modèle avec des os.|Wähle unter Modell zuerst ein Modell mit Knochen aus.|Сначала выберите модель с костями в разделе «Модель».|请先在“模型”中选择带有骨骼的模型。|請先在「模型」中選擇含有骨骼的模型。|まず「モデル」でボーンのあるモデルを選択してください。|먼저 모델에서 뼈대가 있는 모델을 선택하세요.|Kies eerst onder Model een model met botten.
No changes|Sin cambios|Sem alterações|Aucune modification|Keine Änderungen|Нет изменений|没有更改|沒有變更|変更なし|변경 사항 없음|Geen wijzigingen
Start with|Empezar con|Começar com|Commencer par|Beginnen mit|Начать с|起始方式|起始方式|開始方法|시작 방식|Beginnen met
Empty animation|Animación vacía|Animação vazia|Animation vide|Leere Animation|Пустая анимация|空白动画|空白動畫|空のアニメーション|빈 애니메이션|Lege animatie
Make it look around|Haz que mire a los lados|Fazer olhar para os lados|Lui faire regarder autour de lui|Umschauen lassen|Научить оглядываться|让它左右张望|讓牠左右張望|左右を見回す|주변을 둘러보게 하기|Laat het rondkijken
Copy a clip|Copiar una animación|Copiar uma animação|Copier une animation|Animation kopieren|Скопировать анимацию|复制动画片段|複製動畫片段|クリップをコピー|클립 복사|Een clip kopiëren
Create animation|Crear animación|Criar animação|Créer une animation|Animation erstellen|Создать анимацию|创建动画|建立動畫|アニメーションを作成|애니메이션 만들기|Animatie maken
Project clips & presets|Animaciones del proyecto y preajustes|Animações do projeto e predefinições|Animations du projet et préréglages|Projektanimationen und Vorlagen|Анимации проекта и шаблоны|项目动画和预设|專案動畫和預設集|プロジェクトのクリップとプリセット|프로젝트 클립 및 프리셋|Projectclips en voorinstellingen
Source clip|Animación de origen|Animação de origem|Animation source|Quellanimation|Исходная анимация|源动画片段|來源動畫片段|元のクリップ|원본 클립|Bronclip
Edit|Editar|Editar|Modifier|Bearbeiten|Изменить|编辑|編輯|編集|편집|Bewerken
This animation or its references changed. Reopen the project before saving.|La animación o sus referencias cambiaron. Vuelve a abrir el proyecto antes de guardar.|A animação ou suas referências mudaram. Reabra o projeto antes de salvar.|L’animation ou ses références ont changé. Rouvrez le projet avant d’enregistrer.|Die Animation oder ihre Verweise wurden geändert. Öffne das Projekt vor dem Speichern erneut.|Анимация или ссылки на неё изменились. Откройте проект заново перед сохранением.|动画或其引用已更改。请重新打开项目后再保存。|動畫或其參照已變更。請重新開啟專案後再儲存。|アニメーションまたは参照が変更されました。保存前にプロジェクトを開き直してください。|애니메이션 또는 참조가 바뀌었습니다. 저장하기 전에 프로젝트를 다시 여세요.|De animatie of verwijzingen zijn gewijzigd. Open het project opnieuw voordat je opslaat.
Check the animation name, keyframes and destination in RP/animations.|Revisa el nombre de la animación, sus claves y el destino en RP/animations.|Confira o nome, os quadros-chave e o destino da animação em RP/animations.|Vérifiez le nom, les images clés et la destination dans RP/animations.|Prüfe den Namen, die Schlüsselbilder und das Ziel unter RP/animations.|Проверьте имя анимации, ключевые кадры и путь в RP/animations.|请检查动画名称、关键帧和 RP/animations 中的目标路径。|請檢查動畫名稱、關鍵影格和 RP/animations 中的目的地。|アニメーション名、キーフレーム、RP/animations 内の保存先を確認してください。|애니메이션 이름, 키프레임 및 RP/animations 안의 저장 위치를 확인하세요.|Controleer de animatienaam, sleutelframes en bestemming in RP/animations.
This track contains custom animation data. Change it in code to preserve its meaning.|Esta pista contiene datos personalizados. Edítala en código para conservar su comportamiento.|Esta faixa contém dados personalizados. Edite o código para preservar seu comportamento.|Cette piste contient des données personnalisées. Modifiez le code pour préserver le comportement.|Diese Spur enthält eigene Animationsdaten. Bearbeite sie im Code, um das Verhalten zu erhalten.|Дорожка содержит особые данные. Измените их в коде, чтобы сохранить поведение анимации.|此轨道包含自定义动画数据。请在代码中编辑以保留原有行为。|此軌道含有自訂動畫資料。請在程式碼中編輯以保留原始行為。|このトラックにはカスタムデータがあります。動作を維持するにはコードで編集してください。|이 트랙에는 사용자 지정 애니메이션 데이터가 있습니다. 동작을 유지하려면 코드에서 수정하세요.|Deze track bevat eigen animatiegegevens. Bewerk ze in de code om het gedrag te behouden.
This change may affect other actions. Make a copy or confirm editing the original.|El cambio puede afectar a otras acciones. Haz una copia o confirma que quieres editar el original.|Isso pode afetar outras ações. Faça uma cópia ou confirme a edição do original.|Cela peut toucher d’autres actions. Faites une copie ou confirmez la modification de l’original.|Andere Aktionen können betroffen sein. Erstelle eine Kopie oder bestätige das Bearbeiten des Originals.|Изменение может затронуть другие действия. Создайте копию или подтвердите правку оригинала.|更改可能会影响其他动作。请创建副本或确认编辑原件。|變更可能會影響其他動作。請建立副本或確認編輯原始檔。|他の動作にも影響する可能性があります。コピーを作成するか、元のデータの編集を承認してください。|다른 동작에 영향을 줄 수 있습니다. 복사본을 만들거나 원본 편집을 확인하세요.|Dit kan andere acties beïnvloeden. Maak een kopie of bevestig dat je het origineel wilt bewerken.
That name or file already exists. Choose another name.|Ese nombre o archivo ya existe. Elige otro nombre.|Esse nome ou arquivo já existe. Escolha outro nome.|Ce nom ou fichier existe déjà. Choisissez un autre nom.|Dieser Name oder diese Datei existiert bereits. Wähle einen anderen Namen.|Такое имя или файл уже существует. Выберите другое имя.|该名称或文件已存在。请选择其他名称。|此名稱或檔案已存在。請選擇其他名稱。|この名前またはファイルは既に存在します。別の名前を選択してください。|이 이름 또는 파일이 이미 있습니다. 다른 이름을 선택하세요.|De naam of het bestand bestaat al. Kies een andere naam.
This animation exceeds the 2 MiB editing limit. Save a smaller copy in another file.|La animación supera el límite de edición de 2 MiB. Guarda una copia más pequeña en otro archivo.|A animação excede o limite de edição de 2 MiB. Salve uma cópia menor em outro arquivo.|L’animation dépasse la limite de 2 Mio. Enregistrez une copie plus petite dans un autre fichier.|Die Animation überschreitet die Grenze von 2 MiB. Speichere eine kleinere Kopie in einer anderen Datei.|Размер анимации превышает лимит редактора в 2 МиБ. Сохраните уменьшенную копию в другом файле.|动画超过 2 MiB 的编辑限制。请将较小的副本另存为其他文件。|動畫超過 2 MiB 的編輯限制。請將較小的副本另存為其他檔案。|アニメーションが編集上限の 2 MiB を超えています。小さいコピーを別のファイルに保存してください。|애니메이션이 편집 한도인 2 MiB를 초과합니다. 더 작은 복사본을 다른 파일에 저장하세요.|De animatie is groter dan de bewerkingslimiet van 2 MiB. Sla een kleinere kopie op in een ander bestand.
The custom layer already plays with the other actions. Choose a different clip to avoid playing it twice.|La capa personalizada se reproduce junto a las demás acciones. Elige otra animación para evitar repetirla.|A camada personalizada já toca com as outras ações. Escolha outra animação para evitar a reprodução dupla.|Le calque personnalisé est déjà lu avec les autres actions. Choisissez une autre animation pour éviter une double lecture.|Die eigene Ebene läuft bereits mit den anderen Aktionen. Wähle eine andere Animation, damit sie nicht doppelt läuft.|Особый слой уже воспроизводится с другими действиями. Выберите другую анимацию, чтобы избежать двойного воспроизведения.|自定义层已与其他动作一起播放。请选择其他片段以避免重复播放。|自訂圖層已搭配其他動作播放。請選擇其他片段以避免重複播放。|カスタムレイヤーは他の動作と同時に再生されます。二重再生を避けるには別のクリップを選択してください。|사용자 지정 레이어는 이미 다른 동작과 함께 재생됩니다. 중복 재생을 피하려면 다른 클립을 선택하세요.|De eigen laag speelt al mee met de andere acties. Kies een andere clip om dubbel afspelen te voorkomen.
Previous key|Clave anterior|Quadro-chave anterior|Clé précédente|Vorheriges Schlüsselbild|Предыдущий ключ|上一个关键帧|上一個關鍵影格|前のキー|이전 키|Vorig sleutelframe
Next key|Clave siguiente|Próximo quadro-chave|Clé suivante|Nächstes Schlüsselbild|Следующий ключ|下一个关键帧|下一個關鍵影格|次のキー|다음 키|Volgend sleutelframe
Preview speed|Velocidad de vista|Velocidade da prévia|Vitesse de l’aperçu|Vorschautempo|Скорость просмотра|预览速度|預覽速度|プレビュー速度|미리보기 속도|Voorbeeldsnelheid
Select multiple|Selección múltiple|Seleção múltipla|Sélection multiple|Mehrfachauswahl|Множественный выбор|多选|多選|複数選択|여러 개 선택|Meervoudige selectie
Frame grid|Cuadrícula de fotogramas|Grade de quadros|Grille d’images|Bildraster|Сетка кадров|帧网格|影格格線|フレームグリッド|프레임 그리드|Frameraster
Free|Libre|Livre|Libre|Frei|Свободно|自由|自由|自由|자유|Vrij
Previous frame|Fotograma anterior|Quadro anterior|Image précédente|Vorheriges Bild|Предыдущий кадр|上一帧|上一個影格|前のフレーム|이전 프레임|Vorig frame
Next frame|Fotograma siguiente|Próximo quadro|Image suivante|Nächstes Bild|Следующий кадр|下一帧|下一個影格|次のフレーム|다음 프레임|Volgend frame
Copy|Copiar|Copiar|Copier|Kopieren|Копировать|复制|複製|コピー|복사|Kopiëren
Paste|Pegar|Colar|Coller|Einfügen|Вставить|粘贴|貼上|貼り付け|붙여넣기|Plakken
Duplicate|Duplicar|Duplicar|Dupliquer|Duplizieren|Дублировать|创建副本|建立副本|複製|복제|Dupliceren
Delete|Eliminar|Excluir|Supprimer|Löschen|Удалить|删除|刪除|削除|삭제|Verwijderen
Copy pose|Copiar pose|Copiar pose|Copier la pose|Pose kopieren|Скопировать позу|复制姿势|複製姿勢|ポーズをコピー|포즈 복사|Houding kopiëren
First pose → end|Pose inicial → final|Pose inicial → fim|Pose initiale → fin|Erste Pose → Ende|Первая поза → конец|初始姿势 → 末尾|起始姿勢 → 結尾|最初のポーズ → 終了時|첫 포즈 → 끝|Eerste houding → einde
Seconds|Segundos|Segundos|Secondes|Sekunden|Секунды|秒|秒|秒|초|Seconden
Measure|Medir|Medir|Mesurer|Messen|Измерить|测量|測量|計測|측정|Meten
Library|Biblioteca|Biblioteca|Bibliothèque|Bibliothek|Библиотека|资源库|資源庫|ライブラリ|라이브러리|Bibliotheek
Fit preview|Vista previa del ajuste|Prévia do ajuste|Aperçu de l’ajustement|Anpassungsvorschau|Предпросмотр подгонки|适配预览|調整預覽|調整プレビュー|맞춤 미리보기|Aanpassing bekijken
Configured W × H|Configurada An × Al|Definido L × A|Réglage L × H|Eingestellt B × H|Задано Ш × В|已设置宽×高|設定寬×高|設定した幅 × 高さ|설정 너비 × 높이|Ingesteld B × H
Outline style|Estilo de la caja|Estilo do contorno|Style du contour|Umriss|Стиль контура|轮廓样式|輪廓樣式|輪郭のスタイル|윤곽선 스타일|Omtrekstijl
Opacity|Opacidad|Opacidade|Opacité|Deckkraft|Непрозрачность|不透明度|不透明度|不透明度|불투명도|Dekking
I want a height of … blocks|Quiero que mida … bloques|Altura desejada em blocos|Hauteur souhaitée en blocs|Gewünschte Höhe in Blöcken|Желаемая высота в блоках|目标高度（格）|目標高度（格）|目標の高さ（ブロック）|목표 높이(블록)|Gewenste hoogte in blokken
Apply height|Aplicar altura|Aplicar altura|Appliquer la hauteur|Höhe anwenden|Применить высоту|应用高度|套用高度|高さを適用|높이 적용|Hoogte toepassen
Review hitbox|Revisar colisión|Revisar colisão|Vérifier la collision|Trefferbox prüfen|Проверить хитбокс|检查碰撞箱|檢查碰撞箱|当たり判定を確認|충돌 상자 확인|Botsingsvak controleren
Rest height|Altura en reposo|Altura em repouso|Hauteur au repos|Ruhehöhe|Высота в покое|静止高度|靜止高度|静止時の高さ|정지 높이|Rusthoogte
Scaled hitbox|Colisión con escala|Colisão com escala|Collision après mise à l’échelle|Skalierte Kollisionsbox|Хитбокс с масштабом|缩放后的碰撞箱|縮放後的碰撞箱|拡大縮小後の当たり判定|크기가 조정된 충돌 상자|Geschaalde botsingsbox
Enter the base size. Bedrock 26.71 scales the box with the model. The outline includes that scale.|Introduce el tamaño base. Bedrock 26.71 aplica la escala del modelo a la caja. El contorno ya incluye esa escala.|Insira o tamanho base. O Bedrock 26.71 aplica a escala do modelo à caixa. O contorno já inclui essa escala.|Saisissez la taille de base. Bedrock 26.71 met la boîte à l’échelle du modèle. Le contour tient compte de cette échelle.|Gib die Grundgröße ein. Bedrock 26.71 skaliert die Box mit dem Modell. Die Kontur berücksichtigt das bereits.|Введите базовый размер. Bedrock 26.71 масштабирует хитбокс вместе с моделью. Контур уже учитывает масштаб.|输入基础尺寸。基岩版 26.71 会让碰撞箱随模型一起缩放。轮廓已包含缩放。|輸入基礎尺寸。基岩版 26.71 會讓碰撞箱隨模型一起縮放。輪廓已包含縮放。|基本サイズを入力します。Bedrock 26.71 ではモデルと共に当たり判定も拡大縮小されます。輪郭には反映済みです。|기본 크기를 입력하세요. Bedrock 26.71은 모델에 맞춰 충돌 상자 크기도 조정합니다. 윤곽선에 이미 반영되어 있습니다.|Voer de basismaat in. Bedrock 26.71 schaalt de box mee met het model. De omtrek houdt hier al rekening mee.
References|Referencias|Referências|Repères|Referenzen|Ориентиры|参照物|參照物|比較対象|참조|Referenties
Player|Jugador|Jogador|Joueur|Spieler|Игрок|玩家|玩家|プレイヤー|플레이어|Speler
Blocks|Bloques|Blocos|Blocs|Blöcke|Блоки|方块|方塊|ブロック|블록|Blokken
Ruler|Regla|Régua|Règle|Lineal|Линейка|标尺|尺規|定規|눈금자|Liniaal
Center camera|Centrar cámara|Centralizar câmera|Centrer la caméra|Kamera zentrieren|Центрировать камеру|相机居中|攝影機置中|カメラを中央に|카메라 중앙 정렬|Camera centreren
Units|Unidades|Unidades|Unités|Einheiten|Единицы|单位|單位|単位|단위|Eenheden
Model units|Unidades del modelo|Unidades de modelo|Unités du modèle|Modelleinheiten|Единицы модели|模型单位|模型單位|モデル単位|모델 단위|Modeleenheden
Pose and bones|Pose y huesos|Pose e ossos|Pose et os|Pose und Knochen|Поза и кости|姿势和骨骼|姿勢和骨骼|ポーズとボーン|자세 및 뼈대|Houding en botten
Pose|Pose|Pose|Pose|Pose|Поза|姿势|姿勢|ポーズ|자세|Houding
Rest pose|Reposo|Repouso|Au repos|Ruhepose|В покое|静止姿势|靜止姿勢|静止ポーズ|정지 자세|Rusthouding
Current pose|Pose actual|Pose atual|Pose actuelle|Aktuelle Pose|Текущая поза|当前姿势|目前姿勢|現在のポーズ|현재 자세|Huidige houding
Estimated motion envelope|Espacio estimado de la animación|Espaço estimado da animação|Volume estimé du mouvement|Geschätzter Bewegungsraum|Оценка объёма движения|预估运动范围|預估動作範圍|動作範囲の推定|예상 동작 범위|Geschat bewegingsbereik
Visible parts only|Solo partes visibles|Só partes visíveis|Parties visibles uniquement|Nur sichtbare Teile|Только видимые части|仅可见部分|僅可見部分|表示中のパーツのみ|표시된 부분만|Alleen zichtbare delen
Inspect bone|Inspeccionar hueso|Inspecionar osso|Examiner un os|Knochen prüfen|Осмотреть кость|检查骨骼|檢查骨骼|ボーンを調べる|뼈대 검사|Bot inspecteren
Entire model|Modelo completo|Modelo inteiro|Modèle complet|Gesamtes Modell|Вся модель|整个模型|完整模型|モデル全体|전체 모델|Volledig model
Bones|Huesos|Ossos|Os|Knochen|Кости|骨骼|骨骼|ボーン|뼈대|Botten
Cubes|Cubos|Cubos|Cubes|Würfel|Кубы|立方体|立方體|キューブ|큐브|Kubussen
Compare side by side|Comparar lado a lado|Comparar lado a lado|Comparer côte à côte|Nebeneinander vergleichen|Сравнить рядом|并排比较|並排比較|並べて比較|나란히 비교|Naast elkaar vergelijken
Player box|Caja del jugador|Caixa do jogador|Boîte du joueur|Spielerbox|Хитбокс игрока|玩家碰撞箱|玩家碰撞箱|プレイヤーの当たり判定|플레이어 충돌 상자|Spelervak
Zombie box|Caja del zombi|Caixa do zumbi|Boîte du zombie|Zombiebox|Хитбокс зомби|僵尸碰撞箱|殭屍碰撞箱|ゾンビの当たり判定|좀비 충돌 상자|Zombievak
Reference|Referencia|Referência|Repère|Referenz|Ориентир|参照|參照|比較対象|참조|Referentie
Remove comparison|Quitar comparación|Remover comparação|Supprimer la comparaison|Vergleich entfernen|Убрать сравнение|移除比较|移除比較|比較を解除|비교 제거|Vergelijking verwijderen
Partial|Parcial|Parcial|Partiel|Teilweise|Частично|部分|部分|一部|부분|Gedeeltelijk
Clearance|Espacio libre|Espaço livre|Espace libre|Freiraum|Свободное место|净空|淨空|余白|여유 공간|Vrije ruimte
Opening|Abertura|Abertura|Ouverture|Öffnung|Проём|开口|開口|開口部|개구부|Opening
Door|Puerta|Porta|Porte|Tür|Дверь|门|門|ドア|문|Deur
Corridor|Pasillo|Corredor|Couloir|Gang|Коридор|走廊|走廊|廊下|복도|Gang
Tunnel|Túnel|Túnel|Tunnel|Tunnel|Тоннель|隧道|隧道|トンネル|터널|Tunnel
Ceiling|Techo|Teto|Plafond|Decke|Потолок|天花板|天花板|天井|천장|Plafond
Gap|Hueco|Vão|Passage|Lücke|Зазор|间隙|間隙|隙間|틈|Opening
The box fits|La caja cabe|A caixa cabe|La boîte passe|Die Box passt|Хитбокс помещается|碰撞箱可通过|碰撞箱可通過|当たり判定が収まる|충돌 상자가 들어감|Het vak past
The box does not fit|La caja no cabe|A caixa não cabe|La boîte ne passe pas|Die Box passt nicht|Хитбокс не помещается|碰撞箱无法通过|碰撞箱無法通過|当たり判定が収まらない|충돌 상자가 들어가지 않음|Het vak past niet
The model fits|El modelo cabe|O modelo cabe|Le modèle passe|Das Modell passt|Модель помещается|模型可通过|模型可通過|モデルが収まる|모델이 들어감|Het model past
Model crosses the ceiling|El modelo atraviesa el techo|O modelo atravessa o teto|Le modèle dépasse le plafond|Das Modell ragt durch die Decke|Модель проходит сквозь потолок|模型穿过天花板|模型穿過天花板|モデルが天井を突き抜ける|모델이 천장을 뚫음|Model steekt door plafond
The model does not fit|El modelo no cabe|O modelo não cabe|Le modèle ne passe pas|Das Modell passt nicht|Модель не помещается|模型无法通过|模型無法通過|モデルが収まらない|모델이 들어가지 않음|Het model past niet
Point ruler|Regla entre puntos|Régua entre pontos|Règle entre points|Punktmessung|Линейка по точкам|点间标尺|點間尺規|2点間の定規|두 점 자|Puntmeting
Snap to model units|Ajustar a unidades de modelo|Ajustar à grade do modelo|Aligner sur le modèle|An Modelleinheiten ausrichten|Привязка к единицам модели|吸附到模型单位|貼齊模型單位|モデル単位にスナップ|모델 단위에 맞춤|Op modeleenheden uitlijnen
Distance|Distancia|Distância|Distance|Abstand|Расстояние|距离|距離|距離|거리|Afstand
Clear|Limpiar|Limpar|Effacer|Löschen|Очистить|清除|清除|消去|지우기|Wissen
Transparent PNG|PNG transparente|PNG transparente|PNG transparent|Transparentes PNG|Прозрачный PNG|透明 PNG|透明 PNG|透過 PNG|투명 PNG|Transparante PNG
Include references in PNG|Incluir referencias en PNG|Incluir referências no PNG|Inclure les repères dans le PNG|Referenzen im PNG|Включить ориентиры в PNG|在 PNG 中包含参照物|在 PNG 中包含參照物|PNG に比較対象を含める|PNG에 참조 포함|Referenties in PNG
Width × height × depth|Ancho × alto × fondo|Largura × altura × profundidade|Largeur × hauteur × profondeur|Breite × Höhe × Tiefe|Ширина × высота × глубина|宽 × 高 × 深|寬 × 高 × 深|幅 × 高さ × 奥行|너비 × 높이 × 깊이|Breedte × hoogte × diepte
Top Y|Altura máxima|Altura máxima|Hauteur maximale|Oberkante Y|Верхняя точка Y|顶部 Y|頂端 Y|最高 Y|최대 Y|Hoogste Y
Below ground|Bajo el suelo|Abaixo do solo|Sous le sol|Unter dem Boden|Под землёй|地面下|地面下|地面より下|지면 아래|Onder de grond
Above ground|Sobre el suelo|Acima do solo|Au-dessus du sol|Über dem Boden|Над землёй|地面上|地面上|地面より上|지면 위|Boven de grond
Sampling animation…|Midiendo la animación…|Medindo a animação…|Mesure de l’animation…|Animation wird gemessen…|Измерение анимации…|正在测量动画…|正在測量動畫…|アニメーション計測中…|애니메이션 측정 중…|Animatie meten…
Cancel|Cancelar|Cancelar|Annuler|Abbrechen|Отмена|取消|取消|キャンセル|취소|Annuleren
Import geometry|Importar geometría|Importar geometria|Importer une géométrie|Geometrie importieren|Импорт геометрии|导入几何体|匯入幾何體|ジオメトリをインポート|지오메트리 가져오기|Geometrie importeren
All files|Todos los archivos|Todos os arquivos|Tous les fichiers|Alle Dateien|Все файлы|所有文件|所有檔案|すべてのファイル|모든 파일|Alle bestanden
No files selected.|No se seleccionaron archivos.|Nenhum arquivo selecionado.|Aucun fichier sélectionné.|Keine Dateien ausgewählt.|Файлы не выбраны.|未选择文件。|未選擇檔案。|ファイルが選択されていません。|선택한 파일이 없습니다.|Geen bestanden geselecteerd.
Selection cancelled.|Selección cancelada.|Seleção cancelada.|Sélection annulée.|Auswahl abgebrochen.|Выбор отменён.|已取消选择。|已取消選擇。|選択をキャンセルしました。|선택이 취소되었습니다.|Selectie geannuleerd.
Check the filename.|Revisa el nombre del archivo.|Confira o nome do arquivo.|Vérifiez le nom du fichier.|Dateinamen prüfen.|Проверьте имя файла.|请检查文件名。|請檢查檔名。|ファイル名を確認してください。|파일 이름을 확인하세요.|Controleer de bestandsnaam.
Choose a shorter filename.|Elige un nombre más corto.|Escolha um nome mais curto.|Choisissez un nom plus court.|Kürzeren Dateinamen wählen.|Выберите более короткое имя.|请选择较短的文件名。|請選擇較短的檔名。|短いファイル名にしてください。|더 짧은 파일 이름을 선택하세요.|Kies een kortere bestandsnaam.
Import limit|Límite de importación|Limite de importação|Limite d’importation|Importgrenze|Ограничение импорта|导入限制|匯入限制|インポートの上限|가져오기 제한|Importlimiet
Choose a compatible file.|Elige un archivo compatible.|Escolha um arquivo compatível.|Choisissez un fichier compatible.|Eine kompatible Datei wählen.|Выберите совместимый файл.|请选择兼容的文件。|請選擇相容的檔案。|対応するファイルを選択してください。|호환되는 파일을 선택하세요.|Kies een compatibel bestand.
The file is empty or unavailable.|El archivo está vacío o no está disponible.|O arquivo está vazio ou indisponível.|Ce fichier est vide ou indisponible.|Die Datei ist leer oder nicht verfügbar.|Файл пуст или недоступен.|文件为空或不可用。|檔案為空或無法使用。|ファイルが空か、使用できません。|파일이 비어 있거나 사용할 수 없습니다.|Het bestand is leeg of niet beschikbaar.
File too large.|Archivo demasiado grande.|Arquivo muito grande.|Fichier trop volumineux.|Datei zu groß.|Слишком большой файл.|文件太大。|檔案太大。|ファイルが大きすぎます。|파일이 너무 큽니다.|Bestand te groot.
The file was not read completely.|No se leyó el archivo completo.|A leitura do arquivo foi interrompida.|Lecture incomplète du fichier.|Die Datei wurde nur teilweise gelesen.|Файл прочитан не полностью.|未能完整读取文件。|無法完整讀取檔案。|ファイルの読み込みが中断されました。|파일을 끝까지 읽지 못했습니다.|Het bestand is niet volledig gelezen.
Could not read the file. Check access and try again.|No se pudo leer el archivo. Revisa el acceso e inténtalo de nuevo.|Falha ao ler o arquivo. Verifique o acesso e tente de novo.|Lecture impossible. Vérifiez les droits d’accès et réessayez.|Lesen fehlgeschlagen. Zugriff prüfen und erneut versuchen.|Не удалось прочитать файл. Проверьте доступ и повторите попытку.|读取文件失败。请检查访问权限后重试。|讀取檔案失敗。請檢查權限後重試。|ファイルを読み込めません。権限を確認して再試行してください。|파일을 읽지 못했습니다. 권한을 확인하고 다시 시도하세요.|Lezen mislukt. Controleer de toegang en probeer het opnieuw.
Check the PNG file and its dimensions.|Revisa el PNG y sus dimensiones.|Verifique o PNG e as dimensões.|Vérifiez le PNG et ses dimensions.|PNG und Abmessungen prüfen.|Проверьте PNG и его размеры.|请检查 PNG 文件及其尺寸。|請檢查 PNG 檔案及其尺寸。|PNGと画像サイズを確認してください。|PNG 파일과 크기를 확인하세요.|Controleer de PNG en de afmetingen.
Cannot decode this PNG.|No se puede leer este PNG.|Não foi possível ler este PNG.|Impossible de décoder ce PNG.|PNG kann nicht gelesen werden.|Не удаётся прочитать PNG.|无法解码此 PNG。|無法解碼此 PNG。|PNGを読み込めません。|PNG 파일을 읽을 수 없습니다.|Kan deze PNG niet lezen.
Invalid geometry identifier.|Identificador de geometría no válido.|Identificador de geometria inválido.|Identifiant de géométrie invalide.|Ungültige Geometrie-ID.|Неверный идентификатор геометрии.|几何体标识符无效。|幾何體識別碼無效。|ジオメトリの識別子が無効です。|지오메트리 식별자가 잘못되었습니다.|Ongeldige geometrie-ID.
Invalid animation.|Animación no válida.|Animação inválida.|Animation invalide.|Ungültige Animation.|Некорректная анимация.|动画无效。|動畫無效。|無効なアニメーションです。|잘못된 애니메이션입니다.|Ongeldige animatie.
An identifier already exists. Select the project resource instead.|Ya existe un identificador. Selecciona el recurso del proyecto.|O identificador já existe. Selecione o recurso do projeto.|Cet identifiant existe déjà. Sélectionnez la ressource du projet.|Die ID ist bereits vorhanden. Projektressource auswählen.|Идентификатор уже существует. Выберите ресурс проекта.|标识符已存在。请选择项目中的资源。|識別碼已存在。請選擇專案中的資源。|識別子はすでにあります。プロジェクトのリソースを選択してください。|식별자가 이미 존재합니다. 프로젝트 리소스를 선택하세요.|Deze ID bestaat al. Selecteer de projectbron.
Expected a Bedrock model or animation file with a format version.|Se esperaba un modelo o una animación de Bedrock con versión.|Escolha um modelo ou animação do Bedrock com versão de formato.|Sélectionnez un modèle ou une animation Bedrock avec version du format.|Bedrock-Modell oder Animation mit Formatversion auswählen.|Выберите модель или анимацию Bedrock с версией формата.|请选择带有格式版本的基岩版模型或动画。|請選擇含格式版本的基岩版模型或動畫。|形式バージョンのあるBedrockモデルかアニメーションを選んでください。|형식 버전이 있는 Bedrock 모델이나 애니메이션을 선택하세요.|Kies een Bedrock-model of animatie met een formaatversie.
Choose the matching resources before saving.|Elige los recursos correspondientes antes de guardar.|Escolha os recursos correspondentes antes de salvar.|Sélectionnez les ressources correspondantes avant d’enregistrer.|Vor dem Speichern passende Ressourcen auswählen.|Выберите подходящие ресурсы перед сохранением.|请先选择匹配的资源再保存。|請先選擇相符的資源再儲存。|保存前に対応するリソースを選択してください。|저장하기 전에 일치하는 리소스를 선택하세요.|Kies bijpassende bronnen voordat je opslaat.
Choose a match|Elige una opción|Escolha uma opção|Choisissez une option|Passende Option wählen|Выберите вариант|选择匹配项|選擇相符項目|選択してください|일치 항목 선택|Kies een optie
Missing bones|Faltan huesos|Ossos ausentes|Os manquants|Fehlende Knochen|Недостающие кости|缺少骨骼|缺少骨骼|不足するボーン|누락된 본|Ontbrekende botten
This clip stays assigned. Select a different clip or None to remove it.|Se conserva la asignación. Elige otra animación o Ninguna para quitarla.|A animação continua atribuída. Escolha outra ou Nenhuma para removê-la.|L’animation reste affectée. Choisissez une autre animation ou Aucune pour la retirer.|Der Clip bleibt zugeordnet. Wähle einen anderen oder Keine zum Entfernen.|Анимация сохранена. Выберите другую или отключите её.|已保留此动画。可更换动画或选择无以移除。|已保留此動畫。可改選其他動畫或選擇無來移除。|割り当ては維持されます。別のクリップを選ぶか、なしで解除できます。|현재 연결은 유지됩니다. 다른 클립을 선택하거나 없음을 선택해 해제하세요.|De toewijzing blijft behouden. Kies een andere animatie of Geen om deze te verwijderen.
Checking imported files…|Revisando archivos…|Verificando arquivos…|Vérification des fichiers…|Dateien werden geprüft…|Проверка файлов…|正在检查文件…|正在檢查檔案…|ファイルを確認中…|파일 확인 중…|Bestanden controleren…
Check the selected resources before saving.|Revisa los recursos seleccionados antes de guardar.|Confira os recursos selecionados antes de salvar.|Vérifiez les ressources sélectionnées avant d’enregistrer.|Ausgewählte Ressourcen vor dem Speichern prüfen.|Проверьте выбранные ресурсы перед сохранением.|请在保存前检查所选资源。|儲存前請檢查所選資源。|保存前に選択したリソースを確認してください。|저장하기 전에 선택한 리소스를 확인하세요.|Controleer de gekozen bronnen voordat je opslaat.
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
