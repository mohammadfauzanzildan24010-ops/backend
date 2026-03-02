/* ================= IMPORT ================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, 
  signInAnonymously, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  push 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

/* ================= FIREBASE CONFIG ================= */

const firebaseConfig = {
  apiKey: "AIzaSyB5qqnUh94DE4V9rLoiO6-B7cR1AxRdcOs",
  authDomain: "absen-f20ea.firebaseapp.com",
  databaseURL: "https://absen-f20ea-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "absen-f20ea",
  storageBucket: "absen-f20ea.firebasestorage.app",
  messagingSenderId: "397913725838",
  appId: "1:397913725838:web:45d57ed0da312ac15062df",
  measurementId: "G-ZSCCKHRZBP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

/* ================= AUTH CHECK ================= */

/* ================= AUTH CHECK ================= */

onAuthStateChanged(auth, async (user) => {

  const path = window.location.pathname;

  // ===== JIKA SUDAH LOGIN DAN DI LOGIN PAGE =====
  if(user && path.includes("login.html")){

    const adminSnap = await get(ref(db, "admins/" + user.uid));

    if(adminSnap.exists()){
      window.location.replace("admin.html");
    } else {
      window.location.replace("dashboard.html");
    }

    return;
  }

  // ===== JIKA BELUM LOGIN DAN MAU KE DASHBOARD =====
  if(!user && path.includes("dashboard.html")){
    window.location.replace("login.html");
    return;
  }

  // ===== PROTEKSI ADMIN =====
  if(path.includes("admin.html")){

    if(!user){
      window.location.replace("login.html");
      return;
    }

    const adminSnap = await get(ref(db, "admins/" + user.uid));

    if(!adminSnap.exists()){
      alert("Akses ditolak!");
      window.location.replace("dashboard.html");
      return;
    }
  }

});
/* ================= DEVICE ID ================= */

function getDeviceId(){
  let id = localStorage.getItem("deviceId");
  if(!id){
    id = crypto.randomUUID();
    localStorage.setItem("deviceId", id);
  }
  return id;
}

/* ================= LOGIN MAHASISWA ================= */

window.loginMahasiswa = async function(){

  try {

    const nim = document.getElementById("nim").value.trim();
    const nama = document.getElementById("nama").value.trim();
    const prodi = document.getElementById("prodi").value.trim();

    if(!nim || !nama || !prodi){
      alert("Semua field wajib diisi!");
      return;
    }

    const userCred = await signInAnonymously(auth);

    await set(ref(db, "users/" + userCred.user.uid), {
      nim,
      nama,
      prodi,
      deviceId: getDeviceId()
    });

    window.location.href = "dashboard.html";

  } catch(error){
    alert(error.message);
  }

};

/* ================= LOGIN ADMIN ================= */

window.loginAdmin = async function(){

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  try{

    const userCred = await signInWithEmailAndPassword(auth, email, password);

    const adminCheck = await get(ref(db, "admins/" + userCred.user.uid));

    if(!adminCheck.exists()){
      alert("Anda bukan admin!");
      await signOut(auth);
      return;
    }
    await set(ref(db, "adminProfile/" + userCred.user.uid), {
  nama: "Nama Admin",
  jabatan: "Ketua",
  email: userCred.user.email
});

    window.location.href = "admin.html";

  }catch(error){
    alert("Login gagal!");
  }

};

/* ================= ADMIN BUAT MEETING ================= */

let qrInterval;
let currentMeetingId = null;

window.createMeeting = async function(){

  try {

    const user = auth.currentUser;

    if(!user){
      alert("Harus login!");
      return;
    }

    const adminCheck = await get(ref(db, "admins/" + user.uid));

    if(!adminCheck.exists()){
      alert("Hanya admin yang bisa buat QR!");
      return;
    }

    const name = document.getElementById("meetingName").value.trim();

    if(!name){
      alert("Nama pertemuan wajib diisi");
      return;
    }

    const now = Date.now();
    const end = now + (2 * 60 * 60 * 1000);

    const meetingRef = push(ref(db, "meetings"));

    await set(meetingRef, {
      name,
      isActive: true,
      startTime: now,
      endTime: end
    });

    currentMeetingId = meetingRef.key;

    document.getElementById("meetingIdText").innerHTML =
      "ID Meeting: <b>" + currentMeetingId + "</b>";

    startDynamicQR(currentMeetingId);
    loadAttendance(currentMeetingId);

  } catch(error){
    alert(error.message);
  }

};

/* ================= QR ROTATE ================= */

function startDynamicQR(baseId){

  if(qrInterval) clearInterval(qrInterval);

  function generate(){

    const dynamicCode = baseId + "-" + Date.now();

    document.getElementById("qrcode").innerHTML = "";

    new QRCode(document.getElementById("qrcode"), {
      text: dynamicCode,
      width: 250,
      height: 250
    });

  }

  generate();
  qrInterval = setInterval(generate, 30000);
}

/* ================= LOAD ATTENDANCE ================= */

async function loadAttendance(meetingId){

  const attendanceList = document.getElementById("attendanceList");
  if(!attendanceList) return;

  attendanceList.innerHTML = "Loading...";

  const attendanceSnapshot = await get(ref(db, "attendance"));

  attendanceList.innerHTML = "";

  if(!attendanceSnapshot.exists()){
    attendanceList.innerHTML = "Belum ada yang absen.";
    return;
  }

  const data = attendanceSnapshot.val();

  for(let key in data){

    if(data[key].meetingId === meetingId){

      const userSnapshot = await get(ref(db, "users/" + data[key].userId));

      if(userSnapshot.exists()){
        const user = userSnapshot.val();

        attendanceList.innerHTML += `
          <div style="padding:8px;border:1px solid #ccc;margin-bottom:5px;">
            <b>${user.nama}</b><br>
            NIM: ${user.nim}<br>
            Prodi: ${user.prodi}
          </div>
        `;
      }
    }
  }
}

/* ================= LOGOUT ================= */

window.logout = async function(){
  await signOut(auth);
  window.location.href = "login.html";
};

/* ================= SCANNER ================= */

/* ================= SCANNER STABLE VERSION ================= */

/* ================= SCANNER SIMPLE (NATIVE SWITCH) ================= */

if (document.getElementById("reader")) {

  const html5QrCode = new Html5Qrcode("reader");

  onAuthStateChanged(auth, async (user) => {

    if (!user) return;

    const adminCheck = await get(ref(db, "admins/" + user.uid));
    if (adminCheck.exists()) return;

    try {

      await html5QrCode.start(
        { facingMode: "environment" }, // 🔥 jangan pakai deviceId
        {
          fps: 10,
          qrbox: 250
        },
        async (decodedText) => {
          alert("QR terbaca!");
          await html5QrCode.stop();
        }
      );

    } catch (err) {
      alert("Kamera gagal dibuka");
    }

  });

}