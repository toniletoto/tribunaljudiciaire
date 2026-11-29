const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

let selfId = sessionStorage.getItem('webline_peer_id') || crypto.randomUUID();
sessionStorage.setItem('webline_peer_id', selfId);

let eventSource = null;
let heartbeatTimer = null;
let callTimerInterval = null;
let callSeconds = 0;

let peerConnection = null;
let localStream = null;
let activeRemoteId = null;
let activeRemoteName = null;
let pendingOfferEnvelope = null;
let isMuted = false;

const displayNameInput = document.getElementById('displayNameInput');
const roleInput = document.getElementById('roleInput');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const peerListEl = document.getElementById('peerList');
const peerCountBadge = document.getElementById('peerCountBadge');
const callStateBadge = document.getElementById('callStateBadge');
const incomingBanner = document.getElementById('incomingBanner');
const incomingCallerText = document.getElementById('incomingCallerText');
const acceptCallBtn = document.getElementById('acceptCallBtn');
const rejectCallBtn = document.getElementById('rejectCallBtn');
const remoteAvatar = document.getElementById('remoteAvatar');
const remotePeerName = document.getElementById('remotePeerName');
const callTimer = document.getElementById('callTimer');
const muteBtn = document.getElementById('muteBtn');
const hangupBtn = document.getElementById('hangupBtn');
const remoteAudio = document.getElementById('remoteAudio');
const eventLog = document.getElementById('eventLog');

displayNameInput.value = sessionStorage.getItem('webline_name') || `Poste-${selfId.slice(0, 4)}`;
roleInput.value = sessionStorage.getItem('webline_role') || 'Opérateur';

function logEvent(message) {
  const item = document.createElement('li');
  const time = new Date().toLocaleTimeString('fr-FR', { hour12: false });
  item.textContent = `[${time}] ${message}`;
  eventLog.prepend(item);
  while (eventLog.children.length > 40) {
    eventLog.removeChild(eventLog.lastChild);
  }
}

function formatDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function startCallTimer() {
  stopCallTimer();
  callSeconds = 0;
  callTimer.textContent = '00:00';
  callTimerInterval = setInterval(() => {
    callSeconds += 1;
    callTimer.textContent = formatDuration(callSeconds);
  }, 1000);
}

function stopCallTimer() {
  if (callTimerInterval) {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
  }
}

function setCallUiState(state, peerName = 'Aucun correspondant actif') {
  if (state === 'active') {
    callStateBadge.textContent = 'En communication';
    callStateBadge.className = 'badge badge-live';
    remotePeerName.textContent = peerName;
    remoteAvatar.textContent = peerName.slice(0, 2).toUpperCase();
    muteBtn.disabled = false;
    hangupBtn.disabled = false;
  } else if (state === 'calling') {
    callStateBadge.textContent = 'Appel en cours...';
    callStateBadge.className = 'badge';
    remotePeerName.textContent = peerName;
    remoteAvatar.textContent = peerName.slice(0, 2).toUpperCase();
    muteBtn.disabled = false;
    hangupBtn.disabled = false;
  } else {
    callStateBadge.textContent = 'En veille';
    callStateBadge.className = 'badge';
    remotePeerName.textContent = 'Aucun correspondant actif';
    remoteAvatar.textContent = '--';
    callTimer.textContent = '00:00';
    muteBtn.disabled = true;
    hangupBtn.disabled = true;
    isMuted = false;
    muteBtn.textContent = 'Couper micro';
  }
}

async function registerPeer(statusOverride = null) {
  const name = displayNameInput.value.trim() || `Poste-${selfId.slice(0, 4)}`;
  const role = roleInput.value.trim() || 'Opérateur';
  sessionStorage.setItem('webline_name', name);
  sessionStorage.setItem('webline_role', role);

  const status = statusOverride || (peerConnection ? 'en-appel' : 'disponible');
  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: selfId, name, role, status })
  });
  if (res.ok) {
    const data = await res.json();
    selfId = data.id;
    sessionStorage.setItem('webline_peer_id', selfId);
  }
}

function connectEvents() {
  if (eventSource) {
    eventSource.close();
  }
  eventSource = new EventSource(`/api/events?id=${encodeURIComponent(selfId)}`);

  eventSource.addEventListener('directory', (e) => {
    const peers = JSON.parse(e.data);
    renderDirectory(peers);
  });

  eventSource.addEventListener('signal', async (e) => {
    const envelope = JSON.parse(e.data);
    await handleSignal(envelope);
  });

  eventSource.onerror = () => {
    logEvent('Connexion SSE interrompue, reconnexion automatique...');
  };
}

function renderDirectory(peers) {
  const remotePeers = peers.filter(p => p.id !== selfId);
  peerCountBadge.textContent = `${peers.length} connecté${peers.length > 1 ? 's' : ''}`;
  peerListEl.innerHTML = '';

  if (remotePeers.length === 0) {
    peerListEl.innerHTML = '<li class="empty-state">Aucun autre poste actif dans l\'annuaire pour le moment.</li>';
    return;
  }

  for (const peer of remotePeers) {
    const li = document.createElement('li');
    li.className = 'peer-item';

    const meta = document.createElement('div');
    meta.className = 'peer-meta';
    meta.innerHTML = `<span class="peer-name">${escapeHtml(peer.name)}</span><span class="peer-sub">${escapeHtml(peer.role)} · ${escapeHtml(peer.status)}</span>`;

    const callBtn = document.createElement('button');
    callBtn.className = 'btn btn-primary';
    callBtn.textContent = 'Appeler';
    callBtn.disabled = Boolean(peerConnection) || peer.status === 'en-appel';
    callBtn.addEventListener('click', () => startOutgoingCall(peer.id, peer.name));

    li.appendChild(meta);
    li.appendChild(callBtn);
    peerListEl.appendChild(li);
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function ensureLocalAudio() {
  if (localStream) return localStream;
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  return localStream;
}

function createPeerConnection(targetId) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

  pc.onicecandidate = async (event) => {
    if (event.candidate) {
      await sendSignal(targetId, { type: 'ice-candidate', candidate: event.candidate });
    }
  };

  pc.ontrack = (event) => {
    remoteAudio.srcObject = event.streams[0];
    logEvent('Flux audio distant reçu.');
  };

  pc.onconnectionstatechange = () => {
    logEvent(`État connexion P2P : ${pc.connectionState}`);
    if (pc.connectionState === 'connected') {
      setCallUiState('active', activeRemoteName || 'Correspondant');
      startCallTimer();
      registerPeer('en-appel');
    } else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
      cleanupCall(false);
    }
  };

  return pc;
}

async function sendSignal(to, payload) {
  await fetch('/api/signal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: selfId, to, payload })
  });
}

async function startOutgoingCall(targetId, targetName) {
  try {
    activeRemoteId = targetId;
    activeRemoteName = targetName;
    setCallUiState('calling', targetName);
    logEvent(`Appel initié vers ${targetName}...`);

    const stream = await ensureLocalAudio();
    peerConnection = createPeerConnection(targetId);
    stream.getTracks().forEach(track => peerConnection.addTrack(track, stream));

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    await sendSignal(targetId, { type: 'offer', sdp: offer });
  } catch (err) {
    logEvent(`Erreur démarrage appel : ${err.message}`);
    cleanupCall(false);
  }
}

async function handleSignal(envelope) {
  const { from, fromName, payload } = envelope;

  if (payload.type === 'offer') {
    if (peerConnection || pendingOfferEnvelope) {
      await sendSignal(from, { type: 'busy' });
      return;
    }
    pendingOfferEnvelope = envelope;
    incomingCallerText.textContent = `${fromName || from} appelle sur la ligne WebLine.`;
    incomingBanner.classList.remove('hidden');
    logEvent(`Appel entrant de ${fromName || from}.`);
    return;
  }

  if (payload.type === 'answer' && peerConnection) {
    await peerConnection.setRemoteDescription(new RTCSessionDescription(payload.sdp));
    logEvent('Réponse SDP reçue, établissement audio...');
    return;
  }

  if (payload.type === 'ice-candidate' && peerConnection && payload.candidate) {
    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(payload.candidate));
    } catch (_) {}
    return;
  }

  if (payload.type === 'hangup' || payload.type === 'busy' || payload.type === 'reject') {
    logEvent(`Signal reçu : ${payload.type}`);
    cleanupCall(false);
  }
}

acceptCallBtn.addEventListener('click', async () => {
  if (!pendingOfferEnvelope) return;
  const env = pendingOfferEnvelope;
  pendingOfferEnvelope = null;
  incomingBanner.classList.add('hidden');

  try {
    activeRemoteId = env.from;
    activeRemoteName = env.fromName || env.from;
    setCallUiState('calling', activeRemoteName);

    const stream = await ensureLocalAudio();
    peerConnection = createPeerConnection(activeRemoteId);
    stream.getTracks().forEach(track => peerConnection.addTrack(track, stream));

    await peerConnection.setRemoteDescription(new RTCSessionDescription(env.payload.sdp));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    await sendSignal(activeRemoteId, { type: 'answer', sdp: answer });
    logEvent(`Appel accepté avec ${activeRemoteName}.`);
  } catch (err) {
    logEvent(`Erreur acceptation appel : ${err.message}`);
    cleanupCall(false);
  }
});

rejectCallBtn.addEventListener('click', async () => {
  if (!pendingOfferEnvelope) return;
  const target = pendingOfferEnvelope.from;
  pendingOfferEnvelope = null;
  incomingBanner.classList.add('hidden');
  await sendSignal(target, { type: 'reject' });
  logEvent('Appel entrant refusé.');
});

muteBtn.addEventListener('click', () => {
  if (!localStream) return;
  isMuted = !isMuted;
  localStream.getAudioTracks().forEach(t => { t.enabled = !isMuted; });
  muteBtn.textContent = isMuted ? 'Réactiver micro' : 'Couper micro';
  logEvent(isMuted ? 'Microphone coupé.' : 'Microphone réactivé.');
});

hangupBtn.addEventListener('click', () => {
  cleanupCall(true);
});

saveProfileBtn.addEventListener('click', async () => {
  await registerPeer();
  logEvent('Profil mis à jour dans l\'annuaire.');
});

function cleanupCall(notifyRemote) {
  if (notifyRemote && activeRemoteId) {
    sendSignal(activeRemoteId, { type: 'hangup' });
  }
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }
  remoteAudio.srcObject = null;
  activeRemoteId = null;
  activeRemoteName = null;
  pendingOfferEnvelope = null;
  incomingBanner.classList.add('hidden');
  stopCallTimer();
  setCallUiState('idle');
  registerPeer('disponible');
}

window.addEventListener('beforeunload', () => {
  navigator.sendBeacon('/api/leave', JSON.stringify({ id: selfId }));
});

(async function init() {
  await registerPeer('disponible');
  connectEvents();
  heartbeatTimer = setInterval(() => {
    fetch('/api/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selfId, status: peerConnection ? 'en-appel' : 'disponible' })
    }).catch(() => {});
  }, 25000);
  logEvent('WebLine prêt et enregistré dans l\'annuaire.');
})();
