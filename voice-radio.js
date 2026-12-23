/* V13.6: ephemeral 16 kHz mono mu-law audio via Realtime; no recording or DB storage. */
(function(root){
'use strict';
const RATE=16000,SIZE=1920,TTL=2200;
function encode(x){const sign=x<0?128:0;let n=Math.min(32635,Math.round(Math.abs(Math.max(-1,Math.min(1,x)))*32768))+132,exp=7;for(let mask=16384;exp>0&&!(n&mask);mask>>=1)exp--;return (~(sign|(exp<<4)|((n>>(exp+3))&15)))&255}
function decode(b){b=(~b)&255;const n=(((b&15)<<3)+132)<<((b>>4)&7);return ((b&128)?132-n:n-132)/32768}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function pack(bytes){let s='';for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1]||0,c=bytes[i+2]||0;s+=alphabet[a>>2]+alphabet[((a&3)<<4)|(b>>4)]+(i+1<bytes.length?alphabet[((b&15)<<2)|(c>>6)]:'=')+(i+2<bytes.length?alphabet[c&63]:'=')}return s}
function unpack(s){if(typeof s!=='string'||!s.length||s.length>2560||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))return null;const out=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));for(let i=0,j=0;i<s.length;i+=4){const a=alphabet.indexOf(s[i]),b=alphabet.indexOf(s[i+1]),c=Math.max(0,alphabet.indexOf(s[i+2])),d=Math.max(0,alphabet.indexOf(s[i+3]));out[j++]=(a<<2)|(b>>4);if(j<out.length)out[j++]=(b<<4)|(c>>2);if(j<out.length)out[j++]=(c<<6)|d}return out.length&&out.length<=SIZE?out:null}
function createVoiceRadio(d){
 const b=d.button,status=d.status,mute=d.mute,AC=root.AudioContext||root.webkitAudioContext,speakers=new Map();
 let ctx=null,output=null,held=null,generation=0,stream=null,source=null,processor=null,silent=null,talk=null,buf=new Uint8Array(SIZE),used=0,phase=0,sum=0,count=0,notice='',noticeUntil=0,muted=false;
 try{muted=localStorage.getItem('djalka-voice-muted')==='1'}catch{}mute.checked=muted;
 const supported=!!(AC&&root.isSecureContext&&navigator.mediaDevices?.getUserMedia);
 function online(){return !!(d.id()&&d.ready()&&!document.hidden&&navigator.onLine!==false)}
 function message(s){notice=s;noticeUntil=Date.now()+4200;paint()}
 function unlock(){if(!AC||document.hidden)return;try{if(!ctx||ctx.state==='closed'){ctx=new AC();output=ctx.createGain();output.gain.value=muted?0:.85;output.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch{}}
 function send(type,extra={}){return !!(talk&&online()&&d.send({v:1,type,id:talk.id,stream:talk.stream,seq:++talk.seq,pos:d.position(),...extra}))}
 function flush(){if(!used)return true;const data=pack(buf.subarray(0,used));used=0;return send('audio',{data})}
 function stopCapture(){if(processor){processor.onaudioprocess=null;try{processor.disconnect()}catch{}}if(source)try{source.disconnect()}catch{}if(silent)try{silent.disconnect()}catch{}if(stream)for(const t of stream.getTracks())t.stop();stream=source=processor=silent=null;used=phase=sum=count=0}
 function release(){generation++;const pointer=held;held=null;if(talk){flush();send('stop');talk=null}stopCapture();if(typeof pointer==='number')try{if(b.hasPointerCapture(pointer))b.releasePointerCapture(pointer)}catch{}paint()}
 async function start(pointer){
  if(held!==null)return;unlock();
  if(!supported){message('Микрофон недоступен. Откройте игру в HTTPS-браузере.');return}
  if(!online()){message('Рация: требуется LIVE-соединение');return}
  if(d.blocked())return;
  held=pointer;const gen=++generation;paint();let incoming;
  try{
   incoming=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
   if(gen!==generation||held!==pointer||!online()||d.blocked()){incoming.getTracks().forEach(t=>t.stop());if(gen===generation)release();return}
   stream=incoming;
   for(const track of incoming.getAudioTracks())track.addEventListener('ended',()=>{if(gen===generation){release();message('Микрофон отключён')}},{once:true});
   if(ctx?.state!=='running')await ctx?.resume();
   if(gen!==generation||held!==pointer||!online()||d.blocked()){incoming.getTracks().forEach(t=>t.stop());if(gen===generation)release();return}
   if(!ctx||ctx.state!=='running'||ctx.sampleRate<RATE)throw Error('Аудио недоступно');
   source=ctx.createMediaStreamSource(stream);processor=ctx.createScriptProcessor(2048,1,1);silent=ctx.createGain();silent.gain.value=0;
   talk={id:d.id(),stream:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),seq:0};
   if(!send('start'))throw Error('Нет связи');
   processor.onaudioprocess=e=>{
    if(gen!==generation)return;
    if(held===null||!talk||!online()||d.blocked()){release();return}
    const input=e.inputBuffer.getChannelData(0),rate=e.inputBuffer.sampleRate||ctx.sampleRate;
    for(let i=0;i<input.length;i++){sum+=input[i];count++;phase+=RATE;if(phase>=rate){phase-=rate;buf[used++]=encode(sum/count);sum=count=0;if(used===SIZE&&!flush()){release();message('Рация: связь потеряна');return}}}
   };
   for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{if(gen===generation){release();message('Микрофон отключён')}});
   source.connect(processor);processor.connect(silent);silent.connect(ctx.destination);paint();
  }catch(e){if(incoming)incoming.getTracks().forEach(t=>t.stop());if(gen!==generation)return;release();message(e?.name==='NotAllowedError'?'Разрешите микрофон и снова удерживайте кнопку':'Рация: '+String(e?.message||'микрофон недоступен').slice(0,75))}
 }
 function cancelAudio(s){for(const node of s.nodes)try{node.stop()}catch{}s.nodes.clear();s.next=0}
 function disconnect(){release();for(const s of speakers.values())cancelAudio(s);speakers.clear();paint()}
 function receive(p){
  if(!online()||!p||p.v!==1||!d.validId(p.id)||p.id===d.id()||typeof p.stream!=='string'||!/^[a-z0-9-]{5,40}$/.test(p.stream)||!Number.isSafeInteger(p.seq)||p.seq<1||!['start','audio','stop'].includes(p.type))return;
  const now=Date.now();let s=speakers.get(p.id);if(p.type!=='stop'&&!d.audible(p.pos)){if(s){cancelAudio(s);speakers.delete(p.id)}return}
  if(!s||s.stream!==p.stream){if(p.type==='stop'||(s&&s.active&&now-s.at<TTL&&p.type!=='start'))return;if(!s&&speakers.size>=32)return;if(s)cancelAudio(s);s={stream:p.stream,seq:0,at:now,active:false,next:0,nodes:new Set(),window:now,packets:0};speakers.set(p.id,s)}
  if(p.seq<=s.seq||s.stopped)return;
  if(p.type==='stop'){s.seq=p.seq;s.active=false;s.stopped=true;s.at=now;paint();return}
  let bytes=null;if(p.type==='audio'){bytes=unpack(p.data);if(!bytes)return;if(now-s.window>=1000){s.window=now;s.packets=0}if(++s.packets>16)return}
  s.seq=p.seq;s.at=now;s.active=true;s.pos=p.pos;
  if(bytes&&!muted&&ctx?.state==='running')try{const t=ctx.currentTime;if(s.next-t>.65)cancelAudio(s);const audio=ctx.createBuffer(1,bytes.length,RATE),samples=audio.getChannelData(0);for(let i=0;i<bytes.length;i++)samples[i]=decode(bytes[i]);const node=ctx.createBufferSource();node.buffer=audio;node.connect(output);const when=Math.max(t+.055,s.next);s.next=when+audio.duration;s.nodes.add(node);node.onended=()=>{s.nodes.delete(node);try{node.disconnect()}catch{}};node.start(when)}catch{}
  paint();
 }
 function paint(){
  const blocked=d.blocked();b.hidden=blocked;b.setAttribute('aria-pressed',String(!!talk));b.dataset.pending=String(held!==null&&!talk);b.dataset.online=String(online());
  b.title=talk?'Говорите · отпустите для завершения':held!==null?'Разрешение микрофона…':'Удерживайте, чтобы говорить с игроками поблизости';
  const names=[...speakers].filter(([,s])=>s.active&&Date.now()-s.at<TTL).map(([id])=>d.name(id));
  const msg=talk?'🎙 Вы говорите':held!==null?'Микрофон…':Date.now()<noticeUntil?notice:names.length?'🔊 '+names.slice(0,3).join(', ')+(names.length>3?' +'+(names.length-3):''):'';
  status.hidden=blocked||!msg;if(status.textContent!==msg)status.textContent=msg;
 }
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();if(held!==null)return;try{b.setPointerCapture(e.pointerId)}catch{}start(e.pointerId)});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{if(held===e.pointerId)release()});
 root.addEventListener('pointerup',e=>{if(held===e.pointerId)release()},true);root.addEventListener('pointercancel',e=>{if(held===e.pointerId)release()},true);
 b.addEventListener('contextmenu',e=>e.preventDefault());
 b.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();start('key')}});
 b.addEventListener('keyup',e=>{if(held==='key'&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();release()}});
 b.addEventListener('blur',()=>{if(held==='key')release()});
 for(const type of ['pointerdown','pointerup','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true});
 mute.addEventListener('change',()=>{muted=mute.checked;try{localStorage.setItem('djalka-voice-muted',muted?'1':'0')}catch{}if(output)output.gain.value=muted?0:.85;if(muted)for(const s of speakers.values())cancelAudio(s);else unlock()});
 root.addEventListener('blur',release);root.addEventListener('pagehide',disconnect);root.addEventListener('offline',disconnect);document.addEventListener('visibilitychange',()=>{if(document.hidden)disconnect();else if(ctx)unlock()});
 setInterval(()=>{if(held!==null&&(!online()||d.blocked()))release();const now=Date.now();for(const [id,s] of speakers){if(!d.audible(s.pos)){cancelAudio(s);speakers.delete(id);continue}if(now-s.at>TTL)s.active=false;if(now-s.at>10000){cancelAudio(s);speakers.delete(id)}}paint()},200);
 paint();return {receive,release,disconnect};
}
root.DjalkaVoice={createVoiceRadio,encode,decode,pack,unpack};
})(typeof window!=='undefined'?window:globalThis);
