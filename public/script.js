const socket = io();

let localStream;
let peerConnection;

const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");
const startBtn = document.getElementById("start");

const config = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" }
  ]
};

startBtn.onclick = async () => {
  // camera + mic access
  localStream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  localVideo.srcObject = localStream;

  peerConnection = new RTCPeerConnection(config);

  // local tracks add karo
  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  // remote video receive
  peerConnection.ontrack = event => {
    remoteVideo.srcObject = event.streams[0];
  };

  // ice candidates bhejo
  peerConnection.onicecandidate = event => {
    if (event.candidate) {
      socket.emit("signal", { candidate: event.candidate });
    }
  };

  // offer banao
  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);
  socket.emit("signal", { offer });
};

// signal receive
socket.on("signal", async data => {

  if (data.offer) {
    peerConnection = new RTCPeerConnection(config);

    peerConnection.ontrack = event => {
      remoteVideo.srcObject = event.streams[0];
    };

    peerConnection.onicecandidate = event => {
      if (event.candidate) {
        socket.emit("signal", { candidate: event.candidate });
      }
    };

    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    localVideo.srcObject = localStream;

    localStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });

    await peerConnection.setRemoteDescription(data.offer);

    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    socket.emit("signal", { answer });
  }

  if (data.answer) {
    await peerConnection.setRemoteDescription(data.answer);
  }

  if (data.candidate) {
    await peerConnection.addIceCandidate(data.candidate);
  }
});
