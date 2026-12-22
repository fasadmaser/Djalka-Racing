// One private pair. Exchange SDP manually, without a signalling server or TURN.
function createDirectLink(receive, changed) {
  const panel = document.getElementById("pairPanel"),
    code = document.getElementById("pairCode"),
    info = document.getElementById("pairState");
  let pc,
    channel,
    seq = 0,
    instance;
  const id = crypto.randomUUID();
  const ready = () => channel?.readyState === "open";
  function stop() {
    const old = pc;
    pc = channel = null;
    old?.close();
    info.textContent = "Отключено";
    code.value = "";
    changed(false);
  }
  function bind(c) {
    channel = c;
    c.onopen = () => {
      if (channel === c) {
        info.textContent = "Связь установлена · закройте окно";
        code.value = "";
        changed(true);
      }
    };
    c.onclose = () => {
      if (channel === c) stop();
    };
    c.onmessage = (e) => {
      if (channel !== c || typeof e.data !== "string" || e.data.length > 8192)
        return;
      try {
        receive(JSON.parse(e.data), id);
      } catch {}
    };
  }
  async function start(type) {
    const input = code.value.trim();
    try {
      if (type !== "finish") {
        stop();
        instance = crypto.randomUUID();
        const conn = (pc = new RTCPeerConnection({ iceServers: [] }));
        conn.onconnectionstatechange = () => {
          if (conn === pc && conn.connectionState === "failed") stop();
        };
        if (type === "offer")
          bind(
            conn.createDataChannel("drive", {
              ordered: false,
              maxRetransmits: 0,
            }),
          );
        else
          conn.ondatachannel = (e) => {
            if (pc === conn && !channel) bind(e.channel);
          };
      }
      const conn = pc;
      info.textContent = "Подключение…";
      if (type !== "offer") {
        const data = JSON.parse(input);
        if (data.type !== (type === "finish" ? "answer" : "offer"))
          throw Error();
        await conn.setRemoteDescription(data);
        if (type === "finish") {
          code.value = "";
          return;
        }
      }
      await conn.setLocalDescription(
        type === "offer" ? await conn.createOffer() : await conn.createAnswer(),
      );
      if (conn.iceGatheringState !== "complete")
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 5000);
          conn.onicegatheringstatechange = () => {
            if (conn.iceGatheringState === "complete") {
              clearTimeout(timer);
              resolve();
            }
          };
        });
      if (conn !== pc) return;
      if (!conn.localDescription.sdp.includes("a=candidate:")) {
        stop();
        info.textContent = "Нет доступных сетевых адресов. Попробуйте другую сеть Wi-Fi или браузер.";
        return;
      }
      code.value = JSON.stringify(conn.localDescription);
      info.textContent =
        type === "offer"
          ? "Передайте код другу, затем вставьте его ответ"
          : "Передайте полученный ответ первому игроку";
    } catch {
      info.textContent = "Проверьте код и поддержку WebRTC";
    }
  }
  document.getElementById("pairBtn").onclick = () => panel.showModal();
  document.getElementById("pairCopy").onclick = async () => {
    code.select();
    try {
      await navigator.clipboard.writeText(code.value);
    } catch {
      info.textContent = "Скопируйте выделенный код вручную";
    }
  };
  for (const type of ["offer", "answer", "finish"])
    document.getElementById("pair-" + type).onclick = () => start(type);
  document.getElementById("pairStop").onclick = stop;
  function send(packet) {
    if (!ready() || channel.bufferedAmount > 32768) return false;
    try {
      channel.send(JSON.stringify(packet));
      return true;
    } catch {
      return false;
    }
  }
  return {
    id,
    ready,
    race: (data) => send({ event: "race", data }),
    tank: (data) => send({ event: "tank", data }),
    drive: (p) =>
      send({ event: "drive", data: { ...p, id, instance, seq: ++seq } }),
    voice: (data) => send({ event: "voice", data }),
  };
}
