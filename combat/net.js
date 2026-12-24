const RACING_URL='https://wnecczvdvybdkwikjpvg.supabase.co',RACING_KEY='sb_publishable_yWqBx0w8TfnL-WT4NL93tA_KgKlPMq6'
// One consenting host simulates both fighters. Guests send controls only.
export function room(code,host,onData,onClose){
 const topic='realtime:djalka-spar-v2-'+code
 const ws=new WebSocket(RACING_URL.replace('https','wss')+'/realtime/v1/websocket?apikey='+RACING_KEY+'&vsn=1.0.0')
 const id=crypto.randomUUID()
 let ref=0,joined=false,peer='',last=performance.now(),closed=false
 function send(event,payload,channel=topic){
  if(ws.readyState===1&&ws.bufferedAmount<65536)
   ws.send(JSON.stringify({topic:channel,event,payload,ref:String(++ref),join_ref:'1'}))
 }
 function broadcast(data){
  if(joined)send('broadcast',{type:'broadcast',event:'fight',payload:{id,host,to:peer,data}})
 }
 const tick=setInterval(()=>{
  if(performance.now()-last>(peer?6000:90000))close()
  else if(!peer)broadcast({ready:true})
 },550)
 const beat=setInterval(()=>send('heartbeat',{},'phoenix'),18000)
 function close(){
  if(closed)return
  closed=true;clearInterval(tick);clearInterval(beat)
  broadcast({leave:true});ws.close();onClose()
 }
 ws.onclose=close
 ws.onopen=()=>send('phx_join',{config:{broadcast:{self:false,ack:false},private:false}})
 ws.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.topic!==topic||closed)return
  if(m.event==='phx_reply'&&m.ref==='1'){
   if(m.payload.status!=='ok')return close()
   joined=true;broadcast({ready:true});return
  }
  if(m.event!=='broadcast')return
  const p=m.payload?.payload
  if(!p?.id||p.host!==!host||(p.to&&p.to!==id)||(peer&&p.id!==peer))return
  if(!peer){
   if(!p.data?.ready)return
   peer=p.id;broadcast({ready:true})
  }
  last=performance.now()
  if(p.data?.leave)return close()
  onData(p.data)
 }
 return {close,broadcast}
}
