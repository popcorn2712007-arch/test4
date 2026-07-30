//======================================================
// Smart Pill Bottle IoT
// script.js
// Part 1 : BLE + OLED Preview
//======================================================

//================ UUID ==================

const DEVICE_NAME = "ESP32";

const SERVICE_UUID =
"19b10000-e8f2-537e-4f6c-d104768a1214";

const SENSOR_UUID =
"19b10001-e8f2-537e-4f6c-d104768a1214";

const LED_UUID =
"19b10002-e8f2-537e-4f6c-d104768a1214";

//============== BLE Objects ==================

let device = null;
let server = null;
let service = null;

let sensorCharacteristic = null;
let ledCharacteristic = null;

//============== HTML ==================

const bleState =
document.getElementById("bleState");

const oled =
document.getElementById("oledDisplay");

const notificationBox =
document.getElementById("notificationBox");

const battery =
document.getElementById("batteryLevel");

const signal =
document.getElementById("signal");

const deviceStatus =
document.getElementById("deviceStatus");

//============== Buttons ==================

document.getElementById("connectBtn")
.addEventListener("click", connectBLE);

document.getElementById("disconnectBtn")
.addEventListener("click", disconnectBLE);

document.getElementById("btnTaken")
.addEventListener("click",()=>{


    writeBLE("TAKEN");


    saveMedicineHistory(
    "😊 รับประทานยาแล้ว"
    );


});

document.getElementById("btnMiss")
.addEventListener("click", ()=>{

writeBLE("MISS");

});

document.getElementById("btnAlert")
.addEventListener("click", ()=>{

writeBLE("ALERT");

});

//======================================================
// Connect
//======================================================

async function connectBLE(){

try{

device =
await navigator.bluetooth.requestDevice({

filters:[
{name:DEVICE_NAME}
],

optionalServices:[
SERVICE_UUID
]

});

device.addEventListener(
'gattserverdisconnected',
onDisconnected
);

server =
await device.gatt.connect();

service =
await server.getPrimaryService(
SERVICE_UUID
);

sensorCharacteristic =
await service.getCharacteristic(
SENSOR_UUID
);

ledCharacteristic =
await service.getCharacteristic(
LED_UUID
);

await sensorCharacteristic.startNotifications();

sensorCharacteristic.addEventListener(

'characteristicvaluechanged',

handleNotification

);

bleState.innerHTML="🟢 เชื่อมต่อแล้ว";
bleState.className="online";

deviceStatus.innerHTML="Connected";

notificationBox.innerHTML=
"เชื่อมต่อ ESP32 สำเร็จ";

oled.innerHTML=

`SMART PILL

BLE Connected

😊 Ready`;

console.log("Connected");

}
catch(err){

console.log(err);

notificationBox.innerHTML=

"เชื่อมต่อไม่สำเร็จ";

}

}

//======================================================
// Disconnect
//======================================================

async function disconnectBLE(){

if(device){

device.gatt.disconnect();

}

}

//======================================================
// Disconnect Event
//======================================================

function onDisconnected(){

bleState.innerHTML="🔴 ไม่ได้เชื่อมต่อ";

bleState.className="offline";

deviceStatus.innerHTML="Disconnected";

notificationBox.innerHTML=

"ESP32 ถูกตัดการเชื่อมต่อ";

oled.innerHTML=

`SMART PILL

Disconnected

❌`;

}

//======================================================
// Notification
//======================================================

function handleNotification(event){

let value=

new TextDecoder().decode(

event.target.value

);

console.log(value);

// OLED

oled.innerHTML=

`SMART PILL

${value}

😊`;

// Notification

notificationBox.innerHTML=value;

//==================================================
// Receive Battery
//==================================================

if(value.startsWith("BAT:")){

let b=value.replace("BAT:","");

battery.innerHTML=b+" %";

}

//==================================================
// Receive Signal
//==================================================

if(value.startsWith("RSSI:")){

signal.innerHTML=

value.replace("RSSI:","");

}

//==================================================
// Device Ready
//==================================================

if(value=="READY"){

deviceStatus.innerHTML="พร้อมใช้งาน";

}

//==================================================
// Medicine Taken
//==================================================

if(value=="TAKEN"){

notificationBox.innerHTML=

"😊 รับประทานยาแล้ว";

oled.innerHTML=

`SMART PILL

😊

รับยาแล้ว`;

}

//==================================================
// Medicine Miss
//==================================================

if(value=="MISS"){

notificationBox.innerHTML=

"❌ ยังไม่ได้รับยา";

oled.innerHTML=

`SMART PILL

😴

ยังไม่รับยา`;

}

//==================================================
// Alarm
//==================================================

if(value=="ALERT"){

notificationBox.innerHTML=

"🔔 ถึงเวลารับประทานยา";

oled.innerHTML=

`SMART PILL

⏰

Take Medicine`;

}

}

//======================================================
// Write BLE
//======================================================

async function writeBLE(text){

if(!ledCharacteristic){

alert("ยังไม่ได้เชื่อมต่อ ESP32");

return;

}

try{

let encoder=
new TextEncoder();

await ledCharacteristic.writeValue(

encoder.encode(text)

);

console.log("Send : "+text);

}
catch(err){

console.log(err);

}

}

//======================================================
// Part 2A : Medication Schedule
//======================================================

// Input เวลา
const morning = document.getElementById("morning");
const noon = document.getElementById("noon");
const evening = document.getElementById("evening");
const night = document.getElementById("night");

// ปุ่ม Save
document.getElementById("saveSchedule")
.addEventListener("click", saveSchedule);

// โหลดเวลาที่เคยบันทึก
window.addEventListener("load", loadSchedule);

//======================================================
// Save Schedule
//======================================================

function saveSchedule(){

    const m = morning.value;
    const n = noon.value;
    const e = evening.value;
    const ni = night.value;

    if(m=="" || n=="" || e=="" || ni==""){

        alert("กรุณาตั้งเวลาให้ครบทั้ง 4 ช่วง");

        return;

    }

    // Save Browser
    localStorage.setItem("morning",m);
    localStorage.setItem("noon",n);
    localStorage.setItem("evening",e);
    localStorage.setItem("night",ni);

    notificationBox.innerHTML =
    "💾 บันทึกเวลาเรียบร้อย";

    // OLED Preview
    oled.innerHTML =

`SMART PILL

TIME SAVED

😊`;

    //==================================
    // ส่งไป ESP32
    //==================================

    sendScheduleToESP32(m,n,e,ni);

}

//======================================================
// Send Schedule BLE
//======================================================

async function sendScheduleToESP32(m,n,e,ni){

    if(!ledCharacteristic){

        notificationBox.innerHTML =
        "⚠ ยังไม่ได้เชื่อมต่อ ESP32";

        return;

    }

    try{

        const text =
        `TIME:${m},${n},${e},${ni}`;

        const encoder =
        new TextEncoder();

        await ledCharacteristic.writeValue(

            encoder.encode(text)

        );

        console.log(text);

        notificationBox.innerHTML =
        "📤 ส่งเวลาไป ESP32 สำเร็จ";

    }

    catch(err){

        console.log(err);

        notificationBox.innerHTML =
        "❌ ส่งข้อมูลไม่สำเร็จ";

    }

}

//======================================================
// Load Schedule
//======================================================

function loadSchedule(){

    morning.value =
    localStorage.getItem("morning") || "";

    noon.value =
    localStorage.getItem("noon") || "";

    evening.value =
    localStorage.getItem("evening") || "";

    night.value =
    localStorage.getItem("night") || "";

}

//======================================================
// Part 2B : Auto Reminder
//======================================================

// ตรวจสอบทุก 1 วินาที
setInterval(checkMedicineTime,1000);

let alertFlag = {
    morning:false,
    noon:false,
    evening:false,
    night:false
};

//======================================================
// Check Time
//======================================================

function checkMedicineTime(){

    const now = new Date();

    const hh =
    String(now.getHours()).padStart(2,"0");

    const mm =
    String(now.getMinutes()).padStart(2,"0");

    const current =
    `${hh}:${mm}`;

    compareTime(
        current,
        morning.value,
        "statusMorning",
        "🌅 เช้า",
        "morning"
    );

    compareTime(
        current,
        noon.value,
        "statusNoon",
        "☀️ กลางวัน",
        "noon"
    );

    compareTime(
        current,
        evening.value,
        "statusEvening",
        "🌇 เย็น",
        "evening"
    );

    compareTime(
        current,
        night.value,
        "statusNight",
        "🌙 ก่อนนอน",
        "night"
    );

}

//======================================================
// Compare Time
//======================================================

function compareTime(
    now,
    target,
    statusID,
    title,
    key
){

    if(target=="") return;

    const status =
    document.getElementById(statusID);

    // ถึงเวลาแล้ว

    if(now===target && !alertFlag[key]){

        alertFlag[key]=true;

        status.innerHTML=
        "🔔 ถึงเวลารับยา";

        notificationBox.innerHTML=
        `${title}<br>⏰ ถึงเวลารับประทานยา`;

	saveMedicineHistory(
	`${title} 🔔 ถึงเวลารับประทานยา`);

	playAlarm();

	flashNotification();

	increaseAlert();

        oled.innerHTML=

`SMART PILL

${target}

⏰ Take Medicine`;

        writeBLE("ALERT");

    }

    // รีเซ็ตเมื่อเวลาผ่านไป

    if(now!==target){

        alertFlag[key]=false;

    }

}

//======================================================
// Part 2C : OLED Preview + History
//======================================================

const historyList =
document.getElementById("history");

// โหลดประวัติ
loadHistory();

// อัปเดต OLED ทุกวินาที
setInterval(updateOLEDClock,1000);

//======================================================
// OLED Clock
//======================================================

function updateOLEDClock(){

    const now = new Date();

    const hh =
    String(now.getHours()).padStart(2,"0");

    const mm =
    String(now.getMinutes()).padStart(2,"0");

    const ss =
    String(now.getSeconds()).padStart(2,"0");

    const time =
    `${hh}:${mm}:${ss}`;

    let text="😊 Ready";

    if(notificationBox.innerText.includes("ถึงเวลา")){

        text="⏰ Take Medicine";

    }

    if(notificationBox.innerText.includes("รับประทานยาเรียบร้อย")){

        text="✅ Medicine OK";

    }

    oled.innerHTML=

`SMART PILL

${time}

${text}

BLE Ready`;

}

//======================================================
// Save History
//======================================================

function saveHistory(message){

    let list =
    JSON.parse(localStorage.getItem("history")) || [];

    const now = new Date();

    const date =
    now.toLocaleString("th-TH");

    list.unshift({

        time:date,

        text:message

    });

    if(list.length>20){

        list.pop();

    }

    localStorage.setItem(

        "history",

        JSON.stringify(list)

    );

    loadHistory();

}

//======================================================
// Load History
//======================================================

function loadHistory(){

    historyList.innerHTML="";

    let list =
    JSON.parse(localStorage.getItem("history")) || [];

    if(list.length==0){

        historyList.innerHTML=

        "<li>ยังไม่มีข้อมูล</li>";

        return;

    }

    list.forEach(item=>{

        let li =
        document.createElement("li");

        li.innerHTML=

        `${item.time}<br>${item.text}`;

        historyList.appendChild(li);

    });

}

//======================================================
// Part 3 : Statistics + Animation + Alarm
//======================================================

// จำนวนครั้งรับยา
let medicineTaken =
parseInt(localStorage.getItem("takenCount")) || 0;

// จำนวนครั้งแจ้งเตือน
let medicineAlert =
parseInt(localStorage.getItem("alertCount")) || 0;

//======================================================
// Alarm Sound
//======================================================

const audio = new Audio(
"https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg"
);

//======================================================
// Flash Effect
//======================================================

function flashNotification(){

    notificationBox.classList.add("flash");

    setTimeout(()=>{

        notificationBox.classList.remove("flash");

    },5000);

}

//======================================================
// Play Alarm
//======================================================

function playAlarm(){

    audio.play().catch(()=>{});

}

//======================================================
// Stop Alarm
//======================================================

function stopAlarm(){

    audio.pause();

    audio.currentTime=0;

}

//======================================================
// Alert Counter
//======================================================

function increaseAlert(){

    medicineAlert++;

    localStorage.setItem(
        "alertCount",
        medicineAlert
    );

}

//======================================================
// Taken Counter
//======================================================

function increaseTaken(){

    medicineTaken++;

    localStorage.setItem(
        "takenCount",
        medicineTaken
    );

}

//======================================================
// Clear History
//======================================================

function clearHistory(){

    localStorage.removeItem("history");

    historyList.innerHTML=
    "<li>ยังไม่มีข้อมูล</li>";

}

//======================================================
// Add Button
//======================================================

const clearButton =
document.createElement("button");

clearButton.innerHTML="🗑 ล้างประวัติ";

clearButton.style.marginTop="20px";

clearButton.onclick=clearHistory;

historyList.parentElement.appendChild(
clearButton
);

//====================================
// Medicine History
//====================================

function saveMedicineHistory(status){

    let history =
    JSON.parse(localStorage.getItem("medicineHistory")) || [];


    let now = new Date();


    let record = {

        date:
        now.toLocaleDateString("th-TH"),

        time:
        now.toLocaleTimeString("th-TH"),

        status:status

    };


    history.unshift(record);


    // เก็บสูงสุด 50 รายการ

    if(history.length > 50){

        history.pop();

    }


    localStorage.setItem(

        "medicineHistory",

        JSON.stringify(history)

    );


    showMedicineHistory();

}



//====================================
// แสดงประวัติบนหน้าเว็บ
//====================================

function showMedicineHistory(){

    let box =
    document.getElementById("history");


    let history =
    JSON.parse(localStorage.getItem("medicineHistory")) || [];


    box.innerHTML="";


    if(history.length===0){

        box.innerHTML=
        "<li>ยังไม่มีข้อมูล</li>";

        return;

    }



    history.forEach(item=>{


        let li =
        document.createElement("li");


        li.innerHTML =

        `
        📅 ${item.date}
        ⏰ ${item.time}
        <br>
        ${item.status}
        `;


        box.appendChild(li);


    });


}


// โหลดประวัติเมื่อเปิดเว็บ

window.addEventListener(
"load",
showMedicineHistory
);