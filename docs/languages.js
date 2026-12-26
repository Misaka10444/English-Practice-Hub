'use strict';
const languages = {'en-US':'English (US)','zh-CN':'简体中文','ja-JP':'日本語','es-ES':'Español','fr-FR':'Français'};
// One column per locale, in the same order as the language picker.
const labels = Object.fromEntries(`
dictionary|Dictionary|随手查词|辞書|Diccionario|Dictionnaire
lookUp|Look up|查词|調べる|Consultar|Consulter
queryWord|Word or phrase|单词或短语|単語・フレーズ|Palabra o frase|Mot ou expression
variants|One of several pronunciations. Check the context.|有多种读法，请结合语境核对。|発音は文脈によって異なります。|Hay varias pronunciaciones según el contexto.|Plusieurs prononciations selon le contexte.
chinese|Chinese definitions|中文释义|中国語の意味|Definiciones en chino|Définitions en chinois
dataCredit|Dictionary sources and licenses|词典来源与许可|出典とライセンス|Fuentes y licencias|Sources et licences
lookingUp|Looking up…|查词中…|検索中…|Consultando…|Recherche…
dictError|Could not load the dictionary. Try again in a recent browser.|无法加载词典，请使用新版浏览器重试。|辞書を読み込めません。最新のブラウザで再試行してください。|No se pudo cargar el diccionario. Usa un navegador reciente.|Impossible de charger le dictionnaire. Essayez un navigateur récent.
noEntry|No exact match. Try the base form.|没有匹配的释义，请尝试原形。|一致なし。原形をお試しください。|Sin coincidencias. Prueba la forma base.|Aucun résultat. Essayez la forme de base.
jumpDay|Jump to a lesson|跳转到课程|レッスンに移動|Ir a una lección|Aller à une leçon
activities|Practice Library|练习库|練習ライブラリ|Biblioteca de práctica|Exercices
selectSaved|Queue selected|勾选送批|選択した回答を送る|Poner selección en cola|Mettre les réponses choisies en attente
editNote|Edit note|编辑知识点|ノートを編集|Editar nota|Modifier la note
expressions|Expressions|固定表达|表現|Expresiones|Expressions
pronunciation|Pronunciation|发音|発音|Pronunciación|Prononciation
usage|Usage notes|用法辨析|使い分け|Uso|Usage
notes|Notes|学习笔记|ノート|Notas|Notes
knowledge|Knowledge Library|知识库|知識ライブラリ|Biblioteca de conocimientos|Bibliothèque de notions
newNote|Add a note|添加知识点|ノートを追加|Añadir nota|Ajouter une note
general|General|通用知识|共通|General|Général
links|Linked exercises|关联练习|関連する練習|Ejercicios vinculados|Exercices associés
revise|Continue editing|继续修改|編集を続ける|Seguir editando|Continuer à modifier
returnEdit|Withdraw and edit|撤回并修改|取り下げて編集|Retirar y editar|Retirer et modifier
removed|Removed|已移出|除外済み|Retiradas|Retirées
shelve|Remove from saved|移出已保存|保存済みから除外|Quitar de guardadas|Retirer des réponses enregistrées
recover|Restore to saved|恢复到已保存|保存済みに戻す|Volver a guardadas|Restaurer dans les réponses enregistrées
existingDraft|Finish the current draft first. Your earlier answer is unchanged.|请先处理当前草稿，原答已保留。|先に下書きを保存してください。元の回答は変わりません。|Termina el borrador primero. La respuesta sigue intacta.|Terminez le brouillon en cours. La réponse reste intacte.
wordNext|Save and continue|保存并下一词|保存して次へ|Guardar y continuar|Enregistrer et continuer
mistakes|Error tracker|错题追踪|間違いの記録|Registro de errores|Suivi des erreurs
previous|Previous card|上一张|前のカード|Tarjeta anterior|Carte précédente
showFront|Show question|查看正面|表に戻る|Mostrar pregunta|Afficher la question
pauseMotion|Pause animations|暂停动效|アニメーションを停止|Pausar animaciones|Suspendre les animations
resumeMotion|Resume animations|恢复动效|アニメーションを再開|Reanudar animaciones|Reprendre les animations
attempted|Exercises attempted|已作答的练习|解答した問題数|Ejercicios intentados|Exercices tentés
home|Overview|学习概览|ホーム|Resumen|Aperçu
bulk|Queue all shown|全部加入待批改|表示中の回答を添削待ちにする|Poner las visibles en cola|Mettre la sélection en attente
courses|Lessons|课程|レッスン|Lecciones|Leçons
vocab|Vocabulary|词汇|単語|Vocabulario|Vocabulaire
listening|Listening|听力|リスニング|Comprensión oral|Écoute
speaking|Conversation|情景对话|会話|Conversación|Conversation
grammar|Grammar|语法|文法|Gramática|Grammaire
practice|Practice|综合练习|練習|Práctica|Exercices
extra|Extra practice|加练|追加練習|Práctica extra|Exercices bonus
reviews|Flashcards|复习卡片|復習カード|Tarjetas|Cartes mémoire
inbox|Feedback|批改中心|添削|Correcciones|Corrections
archive|History|学习记录|学習履歴|Historial|Historique
data|Data & privacy|数据与隐私|データとプライバシー|Datos y privacidad|Données et confidentialité
learn|Study|学习|学習|Estudio|Étude
track|Progress|进度|進捗|Progreso|Progrès
local|On this device|仅存本机|この端末のみ|En este dispositivo|Sur cet appareil
language|Language|界面语言|言語|Idioma|Langue
theme|Switch theme|切换主题|テーマ切替|Cambiar tema|Changer de thème
menu|Menu|菜单|メニュー|Menú|Menu
welcome|Your English journal|你的英语学习手记|英語学習ノート|Tu diario de inglés|Votre journal d’anglais
start|Start your first lesson|开启第一课|最初のレッスンを作ろう|Crea tu primera lección|Créez votre première leçon
intro|Build a lesson with your own words, listening passages and conversations.|用自己的单词、听力材料和对话创建一节课。|自分の単語や音声原稿、会話でレッスンを作成しましょう。|Añade tus palabras, textos y diálogos para practicar.|Ajoutez votre vocabulaire, vos textes et vos dialogues.
create|New lesson|新建课程|レッスン作成|Nueva lección|Nouvelle leçon
open|Open lesson|进入课程|レッスンを開く|Abrir lección|Ouvrir la leçon
resume|Continue learning|继续学习|学習を続ける|Seguir practicando|Reprendre
recent|Recent lessons|最近课程|最近のレッスン|Últimas lecciones|Leçons récentes
see|View all|查看全部|すべて見る|Ver todo|Tout voir
noLessons|No lessons yet|还没有课程|レッスンはまだありません|Aún no hay lecciones|Aucune leçon pour le moment
emptyHelp|Create a lesson or import a lesson pack to begin.|新建课程或导入课程包即可开始。|レッスンを作成するか教材を読み込んでください。|Crea una lección o importa un paquete.|Créez une leçon ou importez un ensemble.
activity|Study calendar|学习日历|学習カレンダー|Calendario|Calendrier
days|Study days|学习天数|学習日数|Días de estudio|Jours d’étude
due|Due for review|到期复习|復習待ち|Por repasar|À réviser
attempts|Attempts|作答次数|回答数|Respuestas|Réponses
tasks|Exercises|练习题|問題|Ejercicios|Exercices
words|Words|词汇量|単語数|Palabras|Mots
completed|Completed|已完成|完了|Completada|Terminée
finish|Mark complete|标为完成|完了にする|Marcar como completada|Marquer comme terminée
reopen|Reopen|重新开启|再開|Reabrir|Rouvrir
day|Day|第几课|Day|Día|Jour
add|Add exercise|添加练习|問題を追加|Añadir ejercicio|Ajouter un exercice
title|Title|标题|タイトル|Título|Titre
level|Level|难度|レベル|Nivel|Niveau
scene|Topic|场景|場面|Tema|Thème
goal|Learning goal|学习目标|学習目標|Objetivo|Objectif
type|Type|类型|種類|Tipo|Type
word|Word or phrase|单词或短语|単語・フレーズ|Palabra o frase|Mot ou expression
ipa|Pronunciation|音标|発音|Pronunciación|Prononciation
meaning|Meaning|释义|意味|Significado|Sens
example|Example sentence|例句|例文|Ejemplo|Exemple
model|Model answer|参考答案|解答例|Respuesta modelo|Réponse possible
note|Explanation|讲解|解説|Explicación|Explication
script|Listening passage|听力原文|原稿|Texto del audio|Transcription
context|Situation|情境说明|状況|Situación|Situation
prompt|Question|问题|質問|Pregunta|Question
turn|Turn|对话轮次|ターン|Turno|Tour
more|Add question|新增小问|質問を追加|Otra pregunta|Autre question
nextTurn|Add turn|追加一轮|ターン追加|Otro turno|Autre tour
remove|Remove|移除|削除|Quitar|Retirer
save|Save|保存|保存|Guardar|Enregistrer
cancel|Cancel|取消|キャンセル|Cancelar|Annuler
close|Close|关闭|閉じる|Cerrar|Fermer
search|Search|搜索|検索|Buscar|Rechercher
all|All|全部|すべて|Todo|Tout
empty|Nothing here yet|暂无内容|まだ項目がありません|No hay elementos|Aucun élément
answer|Your answer|你的原答|自分の回答|Tu respuesta|Votre réponse
sentence|Use this in a sentence.|用它造一个句子。|例文を作ってみましょう。|Úsalo en una frase.|Utilisez ce terme dans une phrase.
play|Listen|朗读|再生|Escuchar|Écouter
stop|Stop|停止|停止|Detener|Arrêter
speed|Playback speed|语速|再生速度|Velocidad|Vitesse
noSpeech|Speech unavailable. Open the transcript instead.|无法朗读，请展开原文。|再生できません。原稿をご覧ください。|Audio no disponible. Abre el texto.|Lecture indisponible. Consultez la transcription.
only|Save only|仅保存|保存のみ|Solo guardar|Enregistrer seulement
queue|Queue for feedback|加入待批改|添削待ちにする|Pedir corrección|Mettre en attente
queueInfo|The queue stays on this device. Nothing is sent automatically.|待批队列保存在本机，不会自动发送。|添削待ちは端末内に保存され、自動送信されません。|La cola es local. No se envía nada automáticamente.|La file reste sur cet appareil, sans envoi automatique.
draft|Draft saved locally|草稿已保存在本机|下書き保存済み|Borrador local guardado|Brouillon enregistré ici
retry|Try again|重新作答|再挑戦|Reintentar|Réessayer
saved|Saved|已保存|保存済み|Guardada|Enregistrée
pending|Pending|待批改|添削待ち|Pendiente|En attente
reviewed|Reviewed|已批改|添削済み|Corregida|Corrigée
withdraw|Withdraw|撤回送批|取り下げる|Retirar|Retirer de la file
feedback|Add feedback|追加批改|添削を追加|Añadir corrección|Ajouter un retour
comment|Feedback|点评|コメント|Comentario|Commentaire
correction|Correction|纠正|修正|Corrección|Correction
natural|Natural phrasing|自然表达|自然な表現|Expresión natural|Formulation naturelle
reason|Why|错误分析|理由|Motivo|Explication
tag|Focus area|薄弱点|復習ポイント|Área de mejora|Point à revoir
exportQueue|Export pending|导出待批作答|添削待ちを書き出す|Exportar pendientes|Exporter les réponses en attente
importQueue|Import feedback|导入批改|添削を読み込む|Importar correcciones|Importer les corrections
from|From|起始日期|開始日|Desde|Du
to|To|截止日期|終了日|Hasta|Au
new|New|未学|未学習|Nueva|Nouvelle
learning|Learning|学习中|学習中|En curso|En cours
again|Review soon|稍后复习|もう一度|Repasar pronto|À revoir
mastered|Mastered|已掌握|習得済み|Dominada|Acquise
flip|Show answer|查看答案|答えを表示|Ver respuesta|Afficher la réponse
next|Next|下一张|次へ|Siguiente|Suivante
progress|Mastery|掌握状态|習得度|Dominio|Maîtrise
status|Status|状态|状態|Estado|État
backup|Back up everything|备份全部数据|全データを保存|Crear copia completa|Sauvegarde complète
restore|Restore backup|恢复备份|バックアップを復元|Restaurar copia|Restaurer la sauvegarde
replace|Replace all local data with this backup? Save a backup first to keep your current work.|将用备份替换全部本地数据。想保留当前记录，请先备份。确定恢复吗？|端末の全データを置換します。必要なら先に保存してください。復元しますか？|¿Reemplazar todos los datos locales? Guarda antes una copia.|Remplacer toutes les données locales ? Pensez à faire une sauvegarde.
pack|Export lessons|导出课程包|教材を書き出す|Exportar lecciones|Exporter les leçons
importPack|Import lessons|导入课程包|教材を読み込む|Importar lecciones|Importer des leçons
packHelp|Lesson packs contain lesson materials and model answers only. Check the text before sharing.|课程包只含教材与参考答案，分享前请检查文字。|教材には問題と解答例が含まれます。共有前に確認してください。|Los paquetes incluyen material y modelos. Revisa el texto antes de compartir.|Les ensembles contiennent les supports et corrigés types. Vérifiez-les avant partage.
privacy|Data lives in this browser profile. Clearing site data removes it. Backups include drafts and answers. Keep them private.|数据保存在当前浏览器，清除站点数据会丢失记录。备份含草稿和作答，请妥善保管。|このブラウザに保存します。サイトデータの削除で記録も消えます。下書きや回答を含むバックアップは非公開で保管してください。|Los datos se guardan en este navegador. Al borrar sus datos se perderán. Protege las copias con borradores y respuestas.|Les données sont conservées dans ce navigateur. Les effacer supprime le journal. Les sauvegardes contiennent brouillons et réponses, gardez-les privées.
stats|Export activity summary|导出学习概况|学習概要を書き出す|Exportar resumen|Exporter le bilan
statsHelp|Read-only totals only. No lesson text or answers.|只读统计，不含课程正文或作答。|集計のみ。教材や回答は含みません。|Solo cifras, sin textos ni respuestas.|Totaux uniquement, sans textes ni réponses.
speechInfo|Audio uses your browser’s speech service, which may use a network connection.|朗读使用浏览器语音服务，可能联网。|読み上げにはブラウザの音声サービスを使い、通信する場合があります。|La voz del navegador puede usar la red.|La synthèse vocale du navigateur peut utiliser Internet.
invalid|Invalid file or fields. No changes made.|文件或字段无效，未做更改。|形式が無効です。変更はありません。|Datos no válidos. Sin cambios.|Données invalides. Aucune modification.
mismatch|Attempt, status or answer mismatch. No changes made.|编号、状态或原答不匹配，整批未导入。|回答・状態・IDが一致しません。変更はありません。|Respuesta, estado o ID distintos. Sin cambios.|Réponse, état ou ID incorrect. Aucun changement.
needComment|Add a comment for every entry.|请为每条作答填写点评。|各回答にコメントが必要です。|Añade un comentario por respuesta.|Ajoutez un commentaire par réponse.
incomplete|Complete all answers first.|请先答完本组问题。|すべて回答してください。|Completa todas las respuestas.|Complétez toutes les réponses.
storage|Could not save. Check browser storage and reload.|无法保存，请检查浏览器存储并重新加载。|保存できません。ストレージを確認し再読み込みしてください。|Error al guardar. Revisa el almacenamiento y recarga.|Échec de la sauvegarde. Vérifiez le stockage et rechargez.
conflict|Data changed in another tab. Reload before editing.|另一标签页已修改数据，请刷新后再编辑。|別タブで変更されました。再読み込みしてください。|Otra pestaña cambió los datos. Recarga la página.|Modifications dans un autre onglet. Actualisez la page.
ok|Done|完成|完了|Listo|Terminé
`.trim().split('\n').map(line=>{
  const [key,...values] = line.split('|');
  return [key,values];
}));
