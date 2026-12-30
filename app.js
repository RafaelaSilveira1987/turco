// V4: estado carregado do PostgreSQL pela sessão autenticada.
let state=window.__INIT__?.state || {};state.sessions=state.sessions||{};state.cards=state.cards||{};state.minutes=state.minutes||{};state.notes=state.notes||{};state.notebook=state.notebook||{};state.customCards=state.customCards||{};const ALL_CARDS=[...CARDS,...Object.values(state.customCards)];let tab='hoje',selectedLesson=0,selectedCard=null,flip=false,filterLesson='1';const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));function save(){updateCount();scheduleServerSave()}function updateCount(){document.getElementById('doneCount').textContent=Object.keys(state.sessions).filter(k=>state.sessions[k]).length+'/120'}function completedLesson(n){return [1,2,3,4,5].filter(d=>state.sessions[(n-1)*5+d]).length}function cardDue(c){let x=state.cards[c.id];return !x||!x.due||x.due<=Date.now()}function dueCards(){return ALL_CARDS.filter(c=>(filterLesson==='all'||(filterLesson==='custom'?String(c.id).startsWith('note-'):c.aula==+filterLesson))&&cardDue(c))}function md(src){let lines=src.split('\n');let out='',list=null,inTable=false;function close(){if(list){out+='</'+list+'>';list=null}if(inTable){out+='</table>';inTable=false}}for(let line of lines){let t=line.trim();if(!t){close();continue}if(/^!\[.*?\]\((.*?)\)/.test(t)){let path=t.match(/\((.*?)\)/)[1].replace('../imagens/','imagens/');out+='<img loading="lazy" src="'+esc(path)+'">';continue}if(t.startsWith('|')&&t.endsWith('|')){if(/^\|[\s|:-]+\|$/.test(t))continue;if(!inTable){close();out+='<table>';inTable=true}out+='<tr>'+t.slice(1,-1).split('|').map(x=>'<td>'+inline(x.trim())+'</td>').join('')+'</tr>';continue}if(inTable){out+='</table>';inTable=false}let h=t.match(/^(#{1,4})\s+(.*)/);if(h){close();out+='<h'+h[1].length+'>'+inline(h[2])+'</h'+h[1].length+'>';continue}if(t.startsWith('>')){close();out+='<blockquote>'+inline(t.slice(1).trim())+'</blockquote>';continue}let islist=t.match(/^(?:[-*]|\d+\.)\s+(.*)/);if(islist){let next=/^\d+\./.test(t)?'ol':'ul';if(list!==next){close();out+='<'+next+'>';list=next}out+='<li>'+inline(islist[1])+'</li>';continue}close();out+='<p>'+inline(t)+'</p>'}close();return out}function inline(x){return esc(x).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/`(.*?)`/g,'<code>$1</code>')}function go(t){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));render()}function today(){let next=0;for(let i=1;i<=120;i++)if(!state.sessions[i]){next=i;break}let l=next?Math.ceil(next/5):24,d=next?(next-1)%5+1:5;return `<section class="grid"><div class="panel"><small>PRÓXIMA SESSÃO</small><h2>Aula ${String(l).padStart(2,'0')} · Dia ${d}</h2><p>${esc(LESSONS[l-1].title.split('—').slice(1).join('—').trim())}</p><p class="muted">20 minutos: 4 revisão · 5 novo · 6 exercícios · 5 conversação.</p><div class="btnrow"><button class="primary" onclick="openLesson(${l})">Abrir a aula</button><button class="secondary" onclick="complete(${next})">Marcar sessão concluída</button></div></div><div class="panel"><small>BARALHO DA SEMANA</small><h2>${ALL_CARDS.filter(c=>c.aula===l).length} cartões</h2><p>${ALL_CARDS.filter(c=>c.aula===l&&cardDue(c)).length} para estudar ou revisar.</p><div class="btnrow"><button class="primary" onclick="startCards('${l}')">Estudar cartões</button></div></div></section><section class="panel"><h3>Meu material</h3><p>Consulte a apostila original enquanto pratica por aqui.</p><div class="btnrow"><a class="secondary" href="apostila.pdf" target="_blank" style="text-decoration:none">📖 Abrir PDF</a><button class="secondary" onclick="go('caderno')">📓 Meu caderno</button><button class="secondary" onclick="go('progresso')">Ver progresso</button><button class="secondary" id="installAction" onclick="installApp()">📲 Instalar no celular</button></div></section>`}function lessonsScreen(){return `<section class="panel"><h2>Minhas 24 aulas</h2><p class="muted">Cada aula contém 5 sessões de 20 minutos.</p>${LESSONS.map(l=>`<div class="lessonrow"><div><strong>${esc(l.title)}</strong><small>${completedLesson(l.id)}/5 sessões concluídas</small><div class="progress"><div style="width:${completedLesson(l.id)*20}%"></div></div></div><button class="secondary" onclick="openLesson(${l.id})">Abrir</button></div>`).join('')}</section>`}function openLesson(n){selectedLesson=n;tab='aulas';document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));render()}function lessonDetail(){let l=LESSONS[selectedLesson-1];return `<section class="panel"><button class="secondary" onclick="selectedLesson=0;render()">← Voltar à lista</button><h2>${esc(l.title)}</h2><div class="rowfield">${Array.from({length:5},(_,i)=>{let s=(l.id-1)*5+i+1;return `<button class="${state.sessions[s]?'primary':'secondary'}" onclick="complete(${s})">Dia ${i+1} ${state.sessions[s]?'✓':'○'}</button>`}).join('')}</div><p><small>Toque em um dia para marcar/desmarcar sua sessão.</small></p><div class="btnrow"><button class="secondary" onclick="newNote(${l.id})">📓 Anotar nesta aula</button></div><div class="lesson-html">${md(l.markdown)}</div></section>`}function startCards(n){filterLesson=String(n);selectedCard=null;flip=false;go('cards')}function getCard(){let pool=dueCards();if(!pool.length)return null;if(selectedCard&&pool.find(c=>c.id===selectedCard))return pool.find(c=>c.id===selectedCard);selectedCard=pool[0].id;return pool[0]}function rating(n){let c=getCard();if(!c)return;let r=state.cards[c.id]||{step:0};r.step=n===0?0:Math.max(1,(r.step||0)+(n===3?2:n===2?1:0));let offsets=[1/144,1,3,7,14,30,60];let days=n===0?1/144:n===1?1:offsets[Math.min(r.step,offsets.length-1)];r.due=Date.now()+days*86400000;r.last=Date.now();r.reviews=(r.reviews||0)+1;state.cards[c.id]=r;selectedCard=null;flip=false;save();render()}function cardsScreen(){let c=getCard(),all=ALL_CARDS.filter(x=>filterLesson==='all'||(filterLesson==='custom'?String(x.id).startsWith('note-'):x.aula==+filterLesson));return `<section class="panel"><div class="barline"><h2>Flashcards</h2><span class="muted">${dueCards().length} pendentes / ${all.length}</span></div><div class="rowfield"><label>Filtrar:</label><select onchange="filterLesson=this.value;selectedCard=null;flip=false;render()"><option value="all" ${filterLesson==='all'?'selected':''}>Todas as aulas</option><option value="custom" ${filterLesson==='custom'?'selected':''}>Meus cartões</option>${LESSONS.map(l=>`<option value="${l.id}" ${filterLesson==l.id?'selected':''}>Aula ${l.id}</option>`).join('')}</select></div><p class="muted">Toque no cartão para virar. Relembre antes de ver a resposta.</p><div class="btnrow audio-controls"><button class="secondary" onclick="playCardAudio()">🔊 Ouvir em turco</button><button class="secondary" onclick="playCardAudio(true)">🐢 Mais devagar</button><label class="secondary audio-upload">🎵 Enviar MP3 à VPS<input type="file" accept=".mp3,audio/mpeg,audio/mp3" style="display:none" onchange="attachCardAudio(this.files[0]);this.value=''"></label><button class="secondary" onclick="removeCardAudio()">🗑 Remover MP3</button><button class="secondary" onclick="migrateLocalAudios()">☁ Migrar áudios antigos</button></div><p id="audioStatus" class="note-help" role="status">Os MP3s ficam no PostgreSQL e são acessíveis na sua conta. Limite: 8 MB por arquivo.</p>${c?`<div class="cardface" onclick="flip=!flip;render()"><span>${flip?'RESPOSTA':'PERGUNTA'}</span><strong>${esc(flip?c.verso:c.frente)}</strong>${flip?`<em>Pronúncia de referência: ${esc(c.pronuncia)}</em>`:''}<span>↻ Toque para virar</span></div>${flip?`<div class="rating"><button onclick="rating(0)">Errei</button><button onclick="rating(1)">Difícil</button><button onclick="rating(2)">Acertei</button><button onclick="rating(3)">Fácil</button></div>`:`<div class="btnrow"><button class="primary" onclick="flip=true;render()">Mostrar resposta</button></div>`}`:`<div class="panel" style="text-align:center"><h3>🎉 Tudo revisado!</h3><p>Sem cartões vencidos neste filtro. Volte na próxima revisão.</p></div>`}<p class="muted">A pronúncia aproximada foi importada do material original e deve ser conferida com áudio turco nativo antes de usá-la como referência definitiva.</p>${practiceWidget(c)}</section>`}function progressScreen(){let count=Object.keys(state.sessions).filter(k=>state.sessions[k]).length,rev=Object.keys(state.cards).length;return `<section class="grid"><div class="panel"><small>SESSÕES</small><h2>${count} / 120</h2><div class="progress"><div style="width:${100*count/120}%"></div></div></div><div class="panel"><small>CARTÕES PRATICADOS</small><h2>${rev} / ${ALL_CARDS.length}</h2><div class="progress"><div style="width:${100*rev/ALL_CARDS.length}%"></div></div></div></section><section class="panel"><h3>Backup e planilha</h3><p>Baixe seu histórico em CSV, abra no Excel ou faça backup JSON para recuperar neste aplicativo.</p><div class="btnrow"><button class="primary" onclick="exportCSV()">Exportar CSV (Excel)</button><button class="secondary" onclick="exportJSON()">Backup JSON</button><label class="secondary" style="cursor:pointer">Importar backup<input type="file" accept=".json" style="display:none" onchange="importBackup(this.files[0])"></label></div></section><section class="panel"><h3>Registro de estudos</h3><p class="muted">Sessões concluídas por semana/aula.</p>${LESSONS.map(l=>`<div class="lessonrow"><span>Aula ${l.id}: ${esc(l.title.replace(/^Aula \d+ — /,''))}</span><strong>${completedLesson(l.id)}/5</strong></div>`).join('')}</section>`}function complete(n){state.sessions[n]=!state.sessions[n];save();render()}function download(filename,text,type){let blob=new Blob([text],{type});let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),500)}function exportCSV(){let rows=[['Sessão','Aula','Dia','Tema','Concluída']];for(let i=1;i<=120;i++){let l=Math.ceil(i/5);rows.push([i,l,(i-1)%5+1,LESSONS[l-1].title,state.sessions[i]?'Sim':'Não'])}download('progresso_turco_rafa_emre.csv','\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8')}function exportJSON(){download('backup_turco_rafa_emre.json',JSON.stringify({version:3,date:new Date().toISOString(),state},null,2),'application/json')}async function importBackup(file){
 if(!file)return;
 let backup;
 try{
  backup=JSON.parse(await file.text());
  if(!backup||!backup.state||typeof backup.state!=='object'||Array.isArray(backup.state)||!backup.state.sessions||typeof backup.state.sessions!=='object'||!backup.state.cards||typeof backup.state.cards!=='object')throw Error('O arquivo não contém sessões e cartões válidos.');
 }catch(e){notify('Backup inválido: '+e.message,'error',true);return;}
 if(!await confirmAction('Importar o backup e substituir seu progresso atual? Guarde o arquivo original até confirmar a gravação na VPS.',{title:'Importar backup',confirmText:'Sim, importar',danger:true}))return;
 // A API aceita somente estas estruturas; nao descarte chaves desconhecidas silenciosamente.
 const keys=['sessions','cards','minutes','notes','notebook','customCards'];
 const extras=Object.keys(backup.state).filter(k=>!keys.includes(k));
 if(extras.length){notify('O backup contém campos não reconhecidos: '+extras.join(', ')+'. Importação cancelada.','error',true);return;}
 const imported={};
 for(const key of keys){let v=backup.state[key]??{};if(typeof v!=='object'||v===null||Array.isArray(v)){notify('Formato não reconhecido no campo '+key+'. Importação cancelada.','error',true);return;}imported[key]=v;}
 const previousState=state;
 state=imported;
 ALL_CARDS.splice(0,ALL_CARDS.length,...CARDS,...Object.values(state.customCards));
 render();
 dirtyGeneration++;
 syncLabel('● Confirmando importação no PostgreSQL…');
 try {
  // Ignora o debounce e aguarda a resposta real da API.
  await persistLatestState();
  notify('Backup gravado na VPS! Recarregue a página para conferir o progresso.','success');
 }catch(e){
  notify('Servidor NÃO confirmou a importação ('+e.message+'). Não atualize: exporte o estado atual e guarde seu JSON.','error',true);
 }
}function render(){document.getElementById('screen').innerHTML=tab==='hoje'?today():tab==='aulas'?(selectedLesson?lessonDetail():lessonsScreen()):tab==='cards'?cardsScreen():tab==='biblioteca'?libraryScreen():tab==='caderno'?notebookScreen():progressScreen();updateCount()}document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.tab==='aulas')selectedLesson=0;go(b.dataset.tab)}));// V4 online: desregistrar o worker antigo para impedir dados privados em cache.
if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('turco-rafa-emre-')).map(k=>caches.delete(k)))).catch(()=>{})}render();
// Caderno sincronizado com PostgreSQL por usuario.
let activeNoteId=null, notebookQuery='', installPrompt=null;
function notebookEntries(){return Object.values(state.notebook||{}).filter(n=>n&&typeof n==='object').sort((a,b)=>(b.updated||'').localeCompare(a.updated||''))}
function newNote(lesson=0){const id='n'+Date.now()+Math.random().toString(36).slice(2,6);let now=new Date().toISOString();state.notebook[id]={id,title:lesson?`Anotações — Aula ${String(lesson).padStart(2,'0')}`:'Nova anotação',lesson:Number(lesson)||0,content:'',created:now,updated:now};activeNoteId=id;save();go('caderno');setTimeout(()=>document.querySelector('#noteTitle')?.focus(),0)}
function openNote(id){activeNoteId=id;render()}
function setNoteField(field,value){let n=state.notebook[activeNoteId];if(!n)return;n[field]=field==='lesson'?Number(value):value;n.updated=new Date().toISOString();save();let label=document.getElementById('noteSaveStatus');if(label)label.textContent='● Salvando na VPS…';}
async function removeNote(){const id=activeNoteId;const n=state.notebook[id];if(n&&await confirmAction(`Excluir a anotação “${n.title||'Sem título'}”? Esta ação não pode ser desfeita.`,{title:'Excluir anotação',confirmText:'Excluir',danger:true})){delete state.notebook[id];if(activeNoteId===id)activeNoteId=null;save();render();notify('Anotação excluída.','success')}}
function notebookScreen(){let notes=notebookEntries(),matches=notes.filter(n=>[n.title,n.content,LESSONS[n.lesson-1]?.title||'geral'].join(' ').toLocaleLowerCase().includes(notebookQuery.toLocaleLowerCase()));if(!activeNoteId&&notes.length)activeNoteId=notes[0].id;let n=state.notebook[activeNoteId];return `<section class="panel"><div class="barline"><div><small>MEU ESPAÇO DE ESTUDO</small><h2>📓 Meu Caderno</h2></div><button class="primary" onclick="newNote()">+ Nova anotação</button></div><p class="muted">Guarde frases, dificuldades, atividades e descobertas das novelas. As alterações são enviadas ao servidor. Confirme a mensagem "Salvo na VPS" antes de atualizar.</p><div class="note-split"><div><label for="noteSearch"><strong>Buscar nas anotações</strong></label><input id="noteSearch" type="search" placeholder="Buscar palavra ou assunto" value="${esc(notebookQuery)}" oninput="notebookQuery=this.value;updateNoteList()"><div id="noteList" class="note-index">${noteListHTML(matches)}</div></div><div class="note-editor">${n?noteEditorHTML(n):'<div class="note-empty">Seu caderno está pronto. Crie a primeira anotação para começar.</div>'}<div id="customCardEditor"></div></div></div></section><section class="panel"><h3>Guardar e levar seu caderno</h3><p class="muted">Faça backup das aulas, cartões e anotações. Para PDF, escolha uma anotação e use a impressão do dispositivo para salvar como PDF.</p><div class="btnrow"><button class="secondary" onclick="exportJSON()">⬇ Backup completo (.json)</button><button class="secondary" onclick="exportNotesText()">⬇ Exportar caderno (.txt)</button><button class="secondary" onclick="printNote()" ${n?'':'disabled'}>🖨 Salvar anotação em PDF</button></div><p class="note-help">Caderno e progresso são sincronizados com a VPS quando o servidor confirma a gravação. O backup JSON inclui progresso e caderno, mas NÃO os MP3s; eles são guardados separadamente no banco da VPS.</p></section>`}
function noteListHTML(items){return items.length?items.map(n=>`<button class="note-item ${n.id===activeNoteId?'active':''}" onclick="openNote('${n.id}')"><strong>${esc(n.title||'Sem título')}</strong><small>${n.lesson?'Aula '+String(n.lesson).padStart(2,'0'):'Anotação livre'} · ${new Date(n.updated||n.created).toLocaleDateString('pt-BR')}</small></button>`).join(''):'<p class="note-help">Nenhuma anotação encontrada.</p>'}
function updateNoteList(){let items=notebookEntries().filter(n=>[n.title,n.content,LESSONS[n.lesson-1]?.title||'geral'].join(' ').toLocaleLowerCase().includes(notebookQuery.toLocaleLowerCase()));let el=document.getElementById('noteList');if(el)el.innerHTML=noteListHTML(items)}
function noteEditorHTML(n){return `<div class="note-toolbar"><strong>Editar anotação</strong><span class="note-meta" id="noteSaveStatus">✓ Salvo na VPS</span></div><label for="noteTitle">Título</label><input id="noteTitle" type="text" maxlength="160" value="${esc(n.title)}" oninput="setNoteField('title',this.value);updateNoteList()"><label for="noteLesson">Vincular à aula</label><select class="notebook-select" id="noteLesson" onchange="setNoteField('lesson',this.value);updateNoteList()"><option value="0" ${!n.lesson?'selected':''}>Anotação geral / livre</option>${LESSONS.map(l=>`<option value="${l.id}" ${n.lesson===l.id?'selected':''}>${esc(l.title)}</option>`).join('')}</select><label for="noteContent">Meu registro</label><textarea id="noteContent" placeholder="O que aprendi? Frases, pronúncia, exercícios, dúvidas..." oninput="setNoteField('content',this.value)">${esc(n.content||'')}</textarea><div class="btnrow"><button class="secondary" onclick="openCardCreator()">➕ Criar flashcard desta anotação</button></div><div class="note-toolbar"><span class="note-help">Criada em ${new Date(n.created).toLocaleDateString('pt-BR')}</span><button class="danger" onclick="removeNote()">Excluir anotação</button></div>`}
function exportNotesText(){let notes=notebookEntries();let output='CADERNO DE TURCO — RAFA & EMRE\nExportado em '+new Date().toLocaleString('pt-BR')+'\n\n'+notes.map(n=>`${n.title}\n${n.lesson?'Aula '+n.lesson:'Geral'} · ${new Date(n.updated).toLocaleDateString('pt-BR')}\n\n${n.content||'(sem conteúdo)'}\n\n${'—'.repeat(28)}`).join('\n\n');download('meu_caderno_turco.txt',output,'text/plain;charset=utf-8')}
function printNote(){let n=state.notebook[activeNoteId];if(!n)return;document.getElementById('printArea').innerHTML='<h1>'+esc(n.title)+'</h1><p>'+esc(n.lesson?'Aula '+n.lesson:'Anotação livre')+' · '+new Date(n.updated).toLocaleDateString('pt-BR')+'</p><hr><pre>'+esc(n.content||'')+'</pre>';document.body.classList.add('print-note');window.print();setTimeout(()=>document.body.classList.remove('print-note'),1500)}
window.addEventListener('afterprint',()=>document.body.classList.remove('print-note'));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;let b=document.querySelector('#installAction');if(b)b.style.display='inline-flex'});
async function installApp(){if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null}else notify('No Android, abra o menu do Chrome e escolha Instalar app. No iPhone, use Compartilhar > Adicionar à Tela de Início.','info');}


// V4.3 — MP3s privados no PostgreSQL por conta/cartao; IndexedDB legado so para migracao.
// Os MP3s nao sao embutidos no backup JSON (sao copiados no backup do PostgreSQL).
let voiceMode='auto';let soundDbPromise=null;let soundPlayer=null;
function audioDB(){if(!('indexedDB' in window))return Promise.reject(Error('Armazenamento de áudio indisponível'));if(soundDbPromise)return soundDbPromise;soundDbPromise=new Promise((resolve,reject)=>{let req=indexedDB.open('turco-rafa-emre-audios',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('audios'))req.result.createObjectStore('audios')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return soundDbPromise}
async function audioGet(id){const db=await audioDB();return new Promise((resolve,reject)=>{let tx=db.transaction('audios','readonly');let req=tx.objectStore('audios').get(String(id));req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function audioPut(id,blob){const db=await audioDB();return new Promise((resolve,reject)=>{let tx=db.transaction('audios','readwrite');tx.objectStore('audios').put(blob,String(id));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
function turkishText(card){let raw=card.tipo==='vocabulario-inverso'?card.verso:card.frente;return String(raw||'').replace(/^[^a-zA-ZÇĞİÖŞÜçğıöşü]+/u,'').trim()}
function audioNotice(text){let el=document.getElementById('audioStatus');if(el)el.textContent=text}
function speakTurkish(text,slow=false){if(!('speechSynthesis' in window)){audioNotice('A leitura automática não está disponível neste navegador. Anexe um arquivo de áudio.');return}const synth=window.speechSynthesis;synth.cancel();let voices=synth.getVoices();let voice=voices.find(v=>v.lang.toLowerCase().startsWith('tr')&&v.localService)||voices.find(v=>v.lang.toLowerCase().startsWith('tr'));if(!voice){audioNotice('Não encontrei voz turca no dispositivo. Evitei usar uma voz portuguesa para não ensinar a pronúncia errada. Anexe um MP3 turco.');return}let utter=new SpeechSynthesisUtterance(text);utter.lang='tr-TR';utter.voice=voice;utter.rate=slow?0.7:0.9;utter.pitch=1;synth.speak(utter);audioNotice('Voz: '+voice.name+(voice.localService?' (instalada no aparelho)':' (pode exigir conexão)'))}
let audioCatalog=null,audioCatalogPromise=null;
async function loadAudioCatalog(){
 if(audioCatalog)return audioCatalog;
 if(!audioCatalogPromise)audioCatalogPromise=fetch('api/audio?list=1',{credentials:'same-origin',cache:'no-store'})
 .then(async r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})
 .then(r=>audioCatalog=new Set((r.files||[]).map(f=>String(f.card_id))))
 .catch(e=>{audioCatalogPromise=null;throw e});
 return audioCatalogPromise;
}
// Preload catalog to preserve Android's tap gesture when play() is called.
loadAudioCatalog().catch(()=>{});
// Atualizar a lista ao voltar ao app para reconhecer MP3s enviados de outro dispositivo.
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){audioCatalog=null;audioCatalogPromise=null;loadAudioCatalog().catch(()=>{});}
});
let soundUrl=null;
function playBlob(blob,slow){
 if(soundPlayer)soundPlayer.pause();
 if(soundUrl){URL.revokeObjectURL(soundUrl);soundUrl=null;}
 soundUrl=URL.createObjectURL(blob);
 soundPlayer=new Audio(soundUrl);soundPlayer.playbackRate=slow?.78:1;
 return soundPlayer.play();
}
async function playCardAudio(slow=false){
 const card=getCard();if(!card)return;
 const text=turkishText(card);
 // For remote audio, call play() synchronously inside the user's click on Android.
 if(audioCatalog?.has(String(card.id))){
  if(soundPlayer)soundPlayer.pause();
  if(soundUrl){URL.revokeObjectURL(soundUrl);soundUrl=null;}
  soundPlayer=new Audio('api/audio?card='+encodeURIComponent(card.id));soundPlayer.preload='auto';soundPlayer.playbackRate=slow?0.78:1;
  soundPlayer.play().then(()=>audioNotice('🎵 Reproduzindo MP3 seguro da VPS.'))
   .catch(e=>{audioNotice('Não foi possível tocar o MP3: '+e.message);notify('Falha ao reproduzir o áudio.','error')});
  return;
 }
 try{let legacy=await audioGet(card.id);if(legacy){await playBlob(legacy,slow);audioNotice('Áudio deste aparelho (ainda não migrado). Use ☁ Migrar áudios antigos.');return}}
 catch(e){audioNotice('Não foi possível abrir o áudio deste aparelho: '+e.message)}
 // No remote MP3: fall back only to a voice tagged as tr-TR, never Portuguese.
 speakTurkish(text,slow);
}
async function uploadAudioToVps(id,file){
 if(!file||file.size<128||file.size>8*1024*1024)throw Error('O MP3 deve ter até 8 MB.');
 if(!/\.mp3$/i.test(file.name||'audio.mp3')&&!/audio\/(?:mpeg|mp3)/i.test(file.type||''))throw Error('Selecione um arquivo MP3.');
 const fd=new FormData();fd.append('card',String(id));fd.append('audio',file,file.name||'audio.mp3');
 let res=await fetch('api/audio',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-CSRF-Token':window.__INIT__.csrf},body:fd});
 let payload=await res.json().catch(()=>({}));
 if(!res.ok||!payload.ok)throw Error(payload.error||'HTTP '+res.status);
 if(!audioCatalog)audioCatalog=new Set();audioCatalog.add(String(id));
 return payload;
}
async function attachCardAudio(file){
 const card=getCard();if(!card||!file)return;
 audioNotice('● Enviando MP3 para a VPS…');
 try{await uploadAudioToVps(card.id,file);audioNotice('✓ MP3 salvo na VPS e disponível nos seus dispositivos.');notify('MP3 vinculado ao cartão e salvo na VPS.','success')}
 catch(e){audioNotice('⚠ MP3 NÃO salvo: '+e.message);notify('MP3 não foi salvo: '+e.message,'error',true)}
}
async function removeCardAudio(){
 const card=getCard();if(!card)return;
 if(!await confirmAction('Excluir o MP3 deste cartão na VPS? Seus estudos e flashcards continuarão intactos.',{title:'Remover MP3',confirmText:'Remover MP3',danger:true}))return;
 try{let r=await fetch('api/audio?card='+encodeURIComponent(card.id),{method:'DELETE',credentials:'same-origin',headers:{'X-CSRF-Token':window.__INIT__.csrf}});
 let j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error(j.error||'HTTP '+r.status);
 audioCatalog?.delete(String(card.id));if(soundPlayer)soundPlayer.pause();audioNotice('MP3 removido da VPS.');notify('MP3 removido.','success')}
 catch(e){notify('Falha ao remover MP3: '+e.message,'error',true)}
}
async function migrateLocalAudios(){
 try{
  const db=await audioDB();
  const ids=await new Promise((resolve,reject)=>{let q=db.transaction('audios','readonly').objectStore('audios').getAllKeys();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
  if(!ids.length){notify('Este navegador não tem MP3s antigos para migrar.','info');return;}
  await loadAudioCatalog();
  const pending=ids.filter(id=>!audioCatalog.has(String(id)));
  if(!pending.length){notify('Todos os MP3s deste aparelho já existem na VPS.','success');return;}
  if(!await confirmAction(`Encontramos ${pending.length} áudio(s) antigo(s) neste navegador. Enviar para sua conta na VPS?`,{title:'Migrar meus MP3s',confirmText:'Enviar áudios'}))return;
  let done=0,failed=0;
  for(const id of pending){
   audioNotice(`● Migrando MP3 ${done+failed+1} de ${pending.length}…`);
   try{const blob=await audioGet(id);if(!(blob instanceof Blob))throw Error('Formato local inválido');await uploadAudioToVps(id,new File([blob],String(id)+'.mp3',{type:'audio/mpeg'}));done++}
   catch(e){failed++;console.warn('Migração de áudio falhou para ID '+id,e)}
  }
  audioNotice(`Migração: ${done} salvo(s) na VPS, ${failed} falha(s).`);
  notify(`Migração finalizada: ${done} MP3(s) salvos; ${failed} falha(s).`,failed?'error':'success',failed>0);
 }catch(e){notify('Não foi possível migrar MP3s locais: '+e.message,'error',true)}
}
function openCardCreator(){const n=state.notebook[activeNoteId];if(!n)return;let el=document.getElementById('customCardEditor');if(!el)return;let lines=(n.content||'').split('\n').map(x=>x.trim()).filter(Boolean);let guess=(lines.find(x=>/\s[-—–]\s/.test(x))||'').split(/\s[-—–]\s/);el.innerHTML=`<div class="card-creator"><h3>📇 Novo flashcard</h3><p class="muted">Revise as duas faces antes de salvar. Use turco na primeira e português na segunda.</p><label for="customTurkish">Turco</label><input id="customTurkish" maxlength="250" value="${esc(guess[0]||'')}" placeholder="Ex.: Günaydın"><label for="customPortuguese">Português</label><input id="customPortuguese" maxlength="250" value="${esc(guess[1]||'')}" placeholder="Ex.: Bom dia"><label for="customPronuncia">Observação de pronúncia (opcional)</label><input id="customPronuncia" maxlength="250" placeholder="Anote os sons que quer praticar"><div class="btnrow"><button class="primary" onclick="saveCustomCard()">Salvar no meu baralho</button><button class="secondary" onclick="document.getElementById('customCardEditor').innerHTML=''">Cancelar</button></div><p class="note-help" id="customCardStatus"></p></div>`;el.scrollIntoView({block:'nearest',behavior:'smooth'})}
function saveCustomCard(){let tr=document.getElementById('customTurkish')?.value.trim(),pt=document.getElementById('customPortuguese')?.value.trim(),pr=document.getElementById('customPronuncia')?.value.trim();if(!tr||!pt){document.getElementById('customCardStatus').textContent='Preencha a expressão em turco e sua tradução.';return}let n=state.notebook[activeNoteId],id='note-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);let c={id,frente:tr,verso:pt,pronuncia:pr||'Não cadastrada',aula:n.lesson||0,tema:n.title,tipo:'personalizado',noteId:n.id};state.customCards[id]=c;ALL_CARDS.push(c);save();document.getElementById('customCardEditor').innerHTML=`<div class="successline">✓ Cartão criado! <button class="secondary" onclick="startCards('custom')">Estudar meus cartões</button></div>`}
function enhanceLessonAudio(){let container=document.querySelector('.lesson-html');if(!container)return;container.querySelectorAll('table').forEach(table=>{let rows=Array.from(table.querySelectorAll('tr'));let header=rows[0];if(!header)return;let labels=Array.from(header.children).map(c=>c.textContent.trim().toLocaleLowerCase('tr'));let idx=labels.findIndex(s=>s==='turco'||s==='türkçe');if(idx<0)return;rows.slice(1).forEach(row=>{let cell=row.children[idx];if(!cell||cell.querySelector('.speak-inline'))return;let text=cell.textContent.trim();if(!text||text.length>150)return;let btn=document.createElement('button');btn.className='speak-inline';btn.textContent='🔊';btn.title='Ouvir '+text;btn.setAttribute('aria-label','Ouvir '+text);btn.type='button';btn.addEventListener('click',()=>speakTurkish(text));cell.append(' ',btn)})})}
const renderV2=render;render=function(){renderV2();if(tab==='aulas'&&selectedLesson)enhanceLessonAudio()};
// Aviso de versão, sem exigir atualizar o conteúdo ou apagar o banco local.

// V4.1 - salvamento confirmado, serializado e sem falso positivo de importacao.
let serverRevision=Number(window.__INIT__?.revision||0);
let saveTimer=null,syncBlocked=false,lastSyncError='';
let saveQueue=Promise.resolve(),currentSave=null,dirtyGeneration=0,savedGeneration=0;
function syncLabel(message){const el=document.getElementById('syncStatus');if(el)el.textContent=message;const n=document.getElementById('noteSaveStatus');if(n)n.textContent=message;}
function scheduleServerSave(){
 dirtyGeneration++;
 clearTimeout(saveTimer);
 if(syncBlocked){syncLabel('⚠ Sincronização bloqueada. Exporte backup JSON.');return;}
 syncLabel('● Salvando na VPS…');
 saveTimer=setTimeout(()=>{persistLatestState().catch(()=>{});},850);
}
function persistLatestState(){
 clearTimeout(saveTimer);
 // Cada tarefa cria o snapshot somente DEPOIS que a anterior termina.
 const work=saveQueue.catch(()=>{}).then(async()=>{
  if(syncBlocked)throw Error('conflito ou sessão expirada');
  const generation=dirtyGeneration;
  const snapshot=JSON.parse(JSON.stringify(state));
  syncLabel('● Salvando na VPS…');
  let response;
  try{
   response=await fetch('api/state',{method:'PUT',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':window.__INIT__.csrf},body:JSON.stringify({revision:serverRevision,state:snapshot})});
  }catch(e){lastSyncError='conexão indisponível';syncLabel('⚠ Sem conexão. Exporte backup antes de atualizar.');throw Error(lastSyncError);}
  if(!response.ok){
   if(response.status===409||response.status===401||response.status===403)syncBlocked=true;
   lastSyncError='HTTP '+response.status;
   syncLabel('⚠ Gravação NÃO confirmada ('+lastSyncError+'). Exporte backup.');
   throw Error(lastSyncError);
  }
  let result;
  try{result=await response.json()}catch(e){lastSyncError='resposta inválida';syncLabel('⚠ Resposta inválida da API. Exporte backup.');throw Error(lastSyncError)}
  if(!Number.isInteger(result.revision)||result.revision<=serverRevision){lastSyncError='revisão não confirmada';syncLabel('⚠ Sem confirmação da VPS. Exporte backup.');throw Error(lastSyncError)}
  serverRevision=result.revision;savedGeneration=generation;lastSyncError='';
  if(dirtyGeneration===generation){syncLabel('✓ Salvo na VPS (revisão '+serverRevision+')');}
  else{syncLabel('● Existem alterações posteriores…');setTimeout(()=>persistLatestState().catch(()=>{}),0)}
  return result;
 });
 saveQueue=work;
 currentSave=work;
 return work;
}
window.addEventListener('beforeunload',e=>{if(dirtyGeneration>savedGeneration||lastSyncError){e.preventDefault();e.returnValue='';}});
async function logoutV4(){
 if(!await confirmAction('As alterações serão verificadas e salvas antes de encerrar a sessão.',{title:'Sair da conta?',confirmText:'Sair'}))return;
 clearTimeout(saveTimer);
 try{if(dirtyGeneration>savedGeneration)await persistLatestState();else if(currentSave)await currentSave;}catch(e){notify('Não foi possível salvar. Faça backup JSON antes de sair.','error',true);return;}
 await fetch('api/logout',{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':window.__INIT__.csrf}}).catch(()=>{});
 location.href='./';
}


// V4.3 — avisos integrados à interface; nenhum alert() ou confirm() nativo.
function notify(message,kind='info',persistent=false){
 const region=document.getElementById('toastRegion');if(!region){console.warn(message);return;}
 const entry=document.createElement('div');entry.className='app-toast '+kind;entry.setAttribute('role',kind==='error'?'alert':'status');
 const symbol=document.createElement('span');symbol.className='toast-symbol';symbol.textContent=kind==='success'?'✓':kind==='error'?'!':'i';
 const txt=document.createElement('p');txt.textContent=String(message);
 const close=document.createElement('button');close.type='button';close.className='toast-close';close.textContent='×';close.setAttribute('aria-label','Fechar aviso');close.addEventListener('click',()=>entry.remove());
 entry.append(symbol,txt,close);region.appendChild(entry);
 while(region.children.length>3)region.firstElementChild.remove();
 if(!persistent)setTimeout(()=>entry.remove(),kind==='error'?12000:6500);
}
function confirmAction(message,{title='Confirmar ação',confirmText='Confirmar',danger=false}={}){
 return new Promise(resolve=>{
  const root=document.getElementById('dialogRoot');if(!root){resolve(false);return;}
  const previous=document.activeElement;
  root.replaceChildren();
  const overlay=document.createElement('div');overlay.className='app-dialog-backdrop';
  const dialog=document.createElement('div');dialog.className='app-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','dialogTitle');dialog.setAttribute('aria-describedby','dialogText');
  const heading=document.createElement('h2');heading.id='dialogTitle';heading.textContent=title;
  const body=document.createElement('p');body.id='dialogText';body.textContent=message;
  const actions=document.createElement('div');actions.className='dialog-actions';
  const cancel=document.createElement('button');cancel.className='secondary';cancel.textContent='Cancelar';
  const yes=document.createElement('button');yes.className=danger?'danger':'primary';yes.textContent=confirmText;
  const finish=result=>{document.removeEventListener('keydown',keyHandler,true);root.replaceChildren();if(previous&&previous.isConnected)previous.focus();resolve(result)};
  const keyHandler=e=>{if(e.key==='Escape'){e.preventDefault();finish(false)}else if(e.key==='Tab'){const active=document.activeElement;if(e.shiftKey&&active===cancel){e.preventDefault();yes.focus()}else if(!e.shiftKey&&active===yes){e.preventDefault();cancel.focus()}}};
  cancel.addEventListener('click',()=>finish(false));yes.addEventListener('click',()=>finish(true));
  overlay.addEventListener('click',e=>{if(e.target===overlay)finish(false)});
  actions.append(cancel,yes);dialog.append(heading,body,actions);overlay.append(dialog);root.append(overlay);
  document.addEventListener('keydown',keyHandler,true);cancel.focus();
 });
}


// V4.4 — biblioteca privada de MP3s e laboratório de pronúncia.
// Gravações de treino são temporárias no dispositivo; nunca são enviadas à VPS.
// Reconhecimento de fala (quando disponível) é opcional, separado e pode usar servidores do navegador.
let practiceOpen=false,practiceCardId=null,practiceBlob=null,practiceUrl=null;
let practiceRecorder=null,practiceStream=null,practiceTimer=null,practiceRecognition=null;
let practiceTranscription='',practiceSpeechError='',practiceRecording=false;
function practiceTarget(){return ALL_CARDS.find(c=>String(c.id)===String(practiceCardId))||null;}
function releasePracticeStream(){
 if(practiceTimer){clearTimeout(practiceTimer);practiceTimer=null;}
 if(practiceStream){practiceStream.getTracks().forEach(t=>t.stop());practiceStream=null;}
}
function clearPracticeAudio(){
 if(practiceRecorder && practiceRecorder.state==='recording'){
  try{practiceRecorder.ondataavailable=null;practiceRecorder.onstop=null;practiceRecorder.stop()}catch(_e){}
 }
 practiceRecorder=null;releasePracticeStream();practiceRecording=false;
 if(practiceUrl){URL.revokeObjectURL(practiceUrl);practiceUrl=null;}
 practiceBlob=null;practiceTranscription='';practiceSpeechError='';
 if(practiceRecognition){try{practiceRecognition.abort()}catch(_e){}practiceRecognition=null;}
}
function openPractice(id){
 if(!id){const c=getCard();if(!c){notify('Escolha primeiro um cartão.','info');return;}id=c.id;}
 if(String(practiceCardId)!==String(id))clearPracticeAudio();
 practiceCardId=String(id);practiceOpen=true;render();
 document.getElementById('practicePanel')?.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function closePractice(){
 // Manter o áudio na memória enquanto o cartão for o mesmo; soltar o microfone imediatamente.
 if(practiceRecorder?.state==='recording')stopPracticeRecording();
 practiceOpen=false;render();
}
function practiceWidget(card){
 if(!card)return '';
 const chosen=practiceOpen&&String(practiceCardId)===String(card.id);
 if(!chosen)return `<div class="practice-entry"><button class="secondary" onclick="openPractice('${esc(card.id)}')">🎙️ Treinar minha pronúncia</button></div>`;
 const target=turkishText(card);
 const hasMic=('mediaDevices' in navigator)&&!!navigator.mediaDevices?.getUserMedia&&('MediaRecorder' in window);
 const hasRec=!!practiceBlob;
 return `<section class="practice-panel" id="practicePanel" aria-label="Laboratório de pronúncia">
 <div class="barline"><div><small>LABORATÓRIO DE PRONÚNCIA</small><h3>Escute, grave e compare</h3></div><button class="secondary" onclick="closePractice()">Fechar</button></div>
 <p class="practice-target" lang="tr">${esc(target)}</p>
 <p class="muted">Ouça a referência turca, grave sua tentativa e escute as duas versões. O microfone só é ativado quando você tocar em Gravar.</p>
 <div class="btnrow"><button class="secondary" onclick="playCardById('${esc(card.id)}')">🔊 Ouvir referência</button><button class="secondary" onclick="playCardById('${esc(card.id)}',true)">🐢 Referência lenta</button></div>
 <div class="practice-divider"></div>
 <div class="btnrow"><button class="${practiceRecording?'danger':'primary'}" id="recordToggle" onclick="${practiceRecording?'stopPracticeRecording()':'startPracticeRecording()'}" ${!hasMic?'disabled':''}>${practiceRecording?'⏹ Parar gravação':'🎙️ Gravar minha voz'}</button>
 <button class="secondary" ${hasRec?'':'disabled'} onclick="playPracticeAudio()">▶ Ouvir minha gravação</button>
 <button class="secondary" ${hasRec?'':'disabled'} onclick="downloadPracticeAudio()">⬇ Baixar gravação</button></div>
 <p class="note-help" id="practiceStatus" role="status">${practiceRecording?'🔴 Gravando… máximo de 20 segundos.':hasRec?'✓ Gravação pronta para escutar e comparar.':'A gravação fica apenas neste aparelho durante a sessão, não no servidor.'}${!hasMic?' O navegador não disponibiliza gravação de microfone.':''}</p>
 <div class="practice-divider"></div>
 <h4>Comparar as palavras (experimental)</h4>
 <p class="note-help">Opcional: ao tocar em Verificar, fale novamente. O reconhecimento em turco pode enviar sua voz ao serviço do navegador. Ele verifica palavras reconhecidas, <strong>não</strong> dá uma nota confiável de sotaque, sons ou entonação.</p>
 <div class="btnrow"><button class="secondary" onclick="recognizePractice()">🗣️ Verificar palavras faladas</button></div>
 <div id="practiceComparison" class="practice-comparison" aria-live="polite">${practiceComparisonHtml(target)}</div>
 </section>`;
}
function practiceStatus(text){const el=document.getElementById('practiceStatus');if(el)el.textContent=text;}
async function startPracticeRecording(){
 if(practiceRecording)return;
 const c=practiceTarget();if(!c)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){notify('Seu navegador não permite gravar áudio aqui.','error');return;}
 clearPracticeAudio();
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  if(!practiceOpen||String(practiceCardId)!==String(c.id)){stream.getTracks().forEach(t=>t.stop());return;}
  practiceStream=stream;
  const formats=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'];
  const mime=formats.find(type=>MediaRecorder.isTypeSupported(type));
  practiceRecorder=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:64000}:undefined);
  const chunks=[];
  const recorder=practiceRecorder;
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
  recorder.onerror=()=>{releasePracticeStream();practiceRecording=false;practiceStatus('Não foi possível gravar o áudio.');};
  recorder.onstop=()=>{
   releasePracticeStream();practiceRecording=false;
   if(recorder!==practiceRecorder)return;
   const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});
   if(blob.size<100){practiceStatus('Gravação vazia. Tente novamente.');render();return;}
   practiceBlob=blob;practiceUrl=URL.createObjectURL(blob);render();
  };
  recorder.start();practiceRecording=true;render();
  practiceTimer=setTimeout(()=>stopPracticeRecording(),20000);
 }catch(err){releasePracticeStream();practiceRecording=false;
  notify(err?.name==='NotAllowedError'?'Microfone não autorizado. Você pode habilitar nas permissões do site.':'Falha ao iniciar gravação.','error');
 }
}
function stopPracticeRecording(){
 if(practiceTimer){clearTimeout(practiceTimer);practiceTimer=null;}
 if(practiceRecorder?.state==='recording'){try{practiceRecorder.stop()}catch(_e){releasePracticeStream();practiceRecording=false;render();}}
 else{releasePracticeStream();practiceRecording=false;render();}
}
function playPracticeAudio(){
 if(!practiceUrl){notify('Grave sua voz primeiro.','info');return;}
 const a=new Audio(practiceUrl);a.play().catch(()=>notify('Não foi possível tocar a gravação.','error'));
}
function downloadPracticeAudio(){
 if(!practiceBlob||!practiceUrl)return;
 const ext=practiceBlob.type.includes('mp4')?'m4a':practiceBlob.type.includes('ogg')?'ogg':'webm';
 const link=document.createElement('a');link.href=practiceUrl;link.download='minha-pronuncia-'+String(practiceCardId).replace(/[^A-Za-z0-9_-]/g,'')+'.'+ext;
 document.body.append(link);link.click();link.remove();
}
function playCardById(id,slow=false){
 const c=ALL_CARDS.find(x=>String(x.id)===String(id));if(!c)return;
 // Chamada síncrona ao áudio para preservar gesto de toque em Android.
 if(audioCatalog?.has(String(c.id))){
  if(soundPlayer)soundPlayer.pause();
  if(soundUrl){URL.revokeObjectURL(soundUrl);soundUrl=null;}
  soundPlayer=new Audio('api/audio?card='+encodeURIComponent(c.id));soundPlayer.playbackRate=slow?0.78:1;
  soundPlayer.play().catch(()=>notify('Não consegui reproduzir a referência.','error'));return;
 }
 speakTurkish(turkishText(c),slow);
}
function normalizeTurkish(v){return String(v||'').normalize('NFC').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9\s]/gu,' ').replace(/\s+/g,' ').trim();}
function practiceComparisonHtml(target){
 if(practiceSpeechError)return `<p class="muted">${esc(practiceSpeechError)}</p>`;
 if(!practiceTranscription)return '<p class="muted">Nenhuma verificação feita ainda.</p>';
 const expected=normalizeTurkish(target).split(' ').filter(Boolean),heard=normalizeTurkish(practiceTranscription).split(' ').filter(Boolean);
 const same=expected.join(' ')===heard.join(' ');
 return `<div class="practice-compare-grid"><div><small>FRASE ESPERADA</small><strong lang="tr">${esc(target)}</strong></div><div><small>RECONHECIDO</small><strong lang="tr">${esc(practiceTranscription)}</strong></div></div>
 <p class="${same?'practice-ok':'practice-tip'}">${same?'✓ O reconhecedor identificou as mesmas palavras. Compare agora os sons e o ritmo ouvindo as gravações.':'O reconhecedor identificou palavras diferentes. Ouça a referência e repita com calma. O reconhecimento também pode errar.'}</p>`;
}
async function recognizePractice(){
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognition){notify('Reconhecimento de fala em turco não está disponível neste navegador. A gravação e a escuta continuam funcionando.','info',true);return;}
 if(practiceRecording){notify('Pare a gravação antes de iniciar a verificação.','info');return;}
 const accepted=await confirmAction('Este teste fará uma NOVA captação de voz. O reconhecimento do navegador pode enviar sua fala para um serviço externo. Nenhum áudio dessa verificação será guardado pela nossa aplicação. Deseja continuar?',{title:'Verificar palavras em turco',confirmText:'Aceitar e falar'});
 if(!accepted)return;
 try{
  if(practiceRecognition){try{practiceRecognition.abort()}catch(_e){}}
  const recognizer=new SpeechRecognition();practiceRecognition=recognizer;
  recognizer.lang='tr-TR';recognizer.continuous=false;recognizer.interimResults=false;recognizer.maxAlternatives=1;
  practiceTranscription='';practiceSpeechError='Escutando sua frase em turco…';
  updatePracticeComparison();
  recognizer.onresult=e=>{
   if(practiceRecognition!==recognizer)return;
   practiceTranscription=String(e.results?.[0]?.[0]?.transcript||'').trim();
   practiceSpeechError=practiceTranscription?'':'O serviço não reconheceu nenhuma palavra.';
   updatePracticeComparison();
  };
  recognizer.onerror=e=>{
   if(practiceRecognition!==recognizer)return;
   const msg=e.error==='not-allowed'?'Permissão de microfone negada.':e.error==='no-speech'?'Nenhuma fala detectada.':e.error==='language-not-supported'?'Turco indisponível neste serviço.':'Reconhecimento indisponível ('+String(e.error||'erro')+').';
   practiceSpeechError=msg;updatePracticeComparison();
  };
  recognizer.start();
 }catch(_e){practiceSpeechError='Não foi possível iniciar a verificação neste navegador.';updatePracticeComparison();}
}
function updatePracticeComparison(){const el=document.getElementById('practiceComparison'),c=practiceTarget();if(el&&c)el.innerHTML=practiceComparisonHtml(turkishText(c));}
function libraryScreen(){
 const files=audioCatalog?ALL_CARDS.filter(c=>audioCatalog.has(String(c.id))):[];
 if(!audioCatalog)loadAudioCatalog().then(()=>{if(tab==='biblioteca')render()}).catch(()=>{});
 files.sort((a,b)=>(a.aula||0)-(b.aula||0));
 const rows=files.map(c=>`<div class="lessonrow library-row"><div><strong lang="tr">${esc(turkishText(c))}</strong><small>Aula ${esc(c.aula||'pessoal')} · ${esc(c.tipo==='vocabulario-inverso'?c.frente:c.verso)}</small></div><div class="btnrow"><button class="secondary" onclick="playCardById('${esc(c.id)}')">🔊 Ouvir</button><button class="secondary" onclick="openPractice('${esc(c.id)}')">🎙️ Treinar</button></div></div>`).join('');
 return `<section class="panel"><h2>🔊 Minha biblioteca de pronúncia</h2><p class="muted">MP3s privados salvos na VPS: <strong>${files.length}</strong>. Escolha uma frase para ouvir e treinar sua própria fala.</p>${!audioCatalog?'<p>Carregando MP3s…</p>':files.length?rows:'<p>Você ainda não enviou MP3s de referência. Abra Flashcards e use “Enviar MP3 à VPS”.</p>'}</section>${practiceOpen&&practiceTarget()?`<section class="panel">${practiceWidget(practiceTarget())}</section>`:''}`;
}
