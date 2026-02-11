// نظام الحماية والتفعيل والمراقبة
// Auto-load Offline Database if missing
if (typeof OFFLINE_DB === 'undefined' && typeof document !== 'undefined') {
    const s = document.createElement('script');
    s.src = 'js/offline_db.js';
    document.head.appendChild(s);
}

const os = require('os');
const { shell } = require('electron');

// 1. ضع رابط تطبيق جوجل سكربت هنا بعد إنشائه
const API_URL = "https://script.google.com/macros/s/AKfycbx_yZqm2bxSu7K78oDtLNJXvMzNDVeQ_LeMslS6GdRJ3ySGOHKpixm8XxOP10YsMzie/exec"; 
// ^^^^ هام: استبدل الرابط أعلاه بالرابط الجديد الخاص بك بعد عمل Deploy ^^^^
function getMachineId() {
    try {
        return `${os.hostname()}-${os.platform()}-${os.arch()}`;
    } catch (e) {
        // Fallback for Web/Browser (Persistent Machine ID)
        let mid = localStorage.getItem('app_machine_id');
        if (!mid) {
            mid = 'WEB_' + Math.random().toString(36).substr(2, 9).toUpperCase();
            localStorage.setItem('app_machine_id', mid);
        }
        return mid;
    }
} 

function getEnvType() {
    // Basic check: if os module exists and platform is known, likely Electron/Node
    // Or check user agent for Electron
    if (typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().indexOf(' electron/') > -1) {
        return 'EXE';
    }
    return 'WEB';
} 

// --- 2. التفعيل وقاعدة البيانات ---

// [اختياري] كود الحماية الاحتياطي (للاستخدام بدون إنترنت)
// --- 2. التفعيل وقاعدة البيانات ---

// (تم استبدال القائمة اليدوية بملف قاعدة بيانات ضخم js/offline_db.js)
// تأكد من استدعاء ملف offline_db.js قبل هذا الملف في الـ HTML

// دالة مساعدة للتحقق من الهاش محلياً
async function checkOfflineKey(key) {
    // 1. حساب الهاش للمفتاح المدخل
    const msgBuffer = new TextEncoder().encode(key);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    // 2. البحث في قاعدة البيانات الضخمة
    if (typeof OFFLINE_DB !== 'undefined' && Array.isArray(OFFLINE_DB)) {
        return OFFLINE_DB.includes(hashHex);
    }
    
    // Fallback Legacy
    if (typeof OFFLINE_HASHES !== 'undefined') {
        return OFFLINE_HASHES.includes(hashHex);
    }

    return false;
}


// التحقق من التفعيل عند البدء
async function checkActivation() {
    const storedHash = localStorage.getItem('app_serial_hash'); 
    let storedKey = localStorage.getItem('app_serial_key');
    
    const modal = document.getElementById('activation-modal');
    
    if (storedKey) {
        // التحقق السريع (Local Expiry Check only for UI speed, but validate strictly online)
        const expiry = localStorage.getItem('app_key_expiry');
        if (expiry && expiry !== 'LIFETIME') {
            const expiryDate = new Date(expiry);
            if (new Date() > expiryDate) {
                if(modal) {
                    modal.style.display = 'flex';
                    document.getElementById('activation-error').innerText = 'انتهت صلاحية اشتراكك في: ' + expiryDate.toLocaleDateString('ar-SA');
                    document.getElementById('activation-error').style.display = 'block';
                }
                return;
            }
        }

        // البرنامج مفعل مبدئياً
        if (modal) modal.style.display = 'none';

        // التحقق العميق من السيرفر (في الخلفية - ضروري للإنترنت)
        validateKeyWithServer(storedKey);
    } else {
        // غير مفعل
        if (modal) modal.style.display = 'flex';
    }
}

async function validateKeyWithServer(key) {
    // 1. Force Online Check - No Offline Fallback
    if (!navigator.onLine) {
         console.warn("No internet. Skipping background validation, but user is already logged in.");
         return; 
    }

    if (!API_URL) return;
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
             // Use 'no-cors' only if you can't enable CORS on script. 
             // Ideally use normal mode to get response.
             // We will try to get response to VALIDATE.
            redirect: "follow",
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Use text/plain to avoid preflight if possible
            body: JSON.stringify({ 
                action: 'CHECK_STATUS',
                key: key,
                machineId: getMachineId(),
                env: getEnvType()
            })
        });
        
        const data = await response.json();
        
        if (data.valid === false) {
             // Revoked or Expired on Server or Used on another machine
             localStorage.removeItem('app_serial_key');
             localStorage.removeItem('app_key_expiry');
             alert('تنبيه: ' + (data.message || 'تم إيقاف تفعيل البرنامج.'));
             location.reload();
        } else {
             // Update Expiry if changed
             if(data.expires) { 
                 localStorage.setItem('app_key_expiry', data.expires);
             }
        }

    } catch (e) {
        console.log('Background validation failed (Network Error?)', e);
    }
}

// محاولة التفعيل
async function attemptActivate() {
    // 1. Normalize Input
    const rawInput = document.getElementById('activation-code').value;
    const input = rawInput ? rawInput.trim().toUpperCase() : '';
    
    const errorMsg = document.getElementById('activation-error');
    const btn = document.getElementById('activation-btn');
    
    if(!input) return;

    // 2. FORCE INTERNET CHECK
    if (!navigator.onLine) {
        errorMsg.style.display = 'block';
        errorMsg.innerText = 'خطأ: يجب توفر اتصال بالإنترنت لتفعيل البرنامج لأول مرة.';
        return;
    }

    btn.disabled = true;
    btn.innerText = 'جاري الاتصال بالسيرفر...';
    errorMsg.style.display = 'none';

    // 3. Online Check (Strict)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 second timeout

    try {
        // We use a hack for Google Scripts sometimes with 'no-cors', but to READ response we need CORS.
        // Assuming your script is deployed as "Anyone", it supports CORS.
        const response = await fetch(API_URL, {
            method: 'POST',
            signal: controller.signal, 
            redirect: "follow",
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'ACTIVATE_KEY',
                key: input,
                machineId: getMachineId(),
                platform: (typeof navigator !== 'undefined' ? navigator.platform : 'Unknown'),
                env: getEnvType()
            })
        });
        
        clearTimeout(timeoutId); 

        if (!response.ok) {
             throw new Error(`Server Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.valid) {
            // Success! Save Locally
            localStorage.setItem('app_serial_key', input);
            localStorage.setItem('app_key_expiry', data.expires || 'LIFETIME');
            
            alert('تم التفعيل بنجاح!\n' + (data.expires === 'LIFETIME' ? 'مدة الصلاحية: مدى الحياة' : 'ينتهي في: ' + new Date(data.expires).toLocaleDateString()));
            
            document.getElementById('activation-modal').style.display = 'none';
        } else {
             // Server rejected it (Used, Expired, Invalid)
             throw new Error(data.message || 'الكود غير صحيح أو مستخدم من قبل');
        }

    } catch (e) {
        console.error(e);
        let msg = 'فشل الاتصال بالسيرفر.';
        if (e.name === 'AbortError') msg = 'انتهت مهلة الاتصال. الإنترنت بطيء جداً.';
        else if (e.message) msg = e.message;
        
        errorMsg.innerText = msg;
        errorMsg.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.innerText = 'تفعيل البرنامج';
    }
}

// دالة التتبع والمراقبة (Legacy/Simple Logger)
async function trackUsage(type, serialHash) {
    // We handle logging in ACTIVATE_KEY action now.
    // Use this for LOGIN events only if needed.
    if(type === 'LOGIN') return; 
}

// --- 4. فحص حالة النظام (إشعارات + صيانة) ---
async function checkSystemStatus() {
    if (!API_URL) return;

    try {
        const response = await fetch(API_URL + '?type=status'); // A generic type, though previous code ignored type if not 'stats' in old version, but new code handles all GETs similarly for stats
        const data = await response.json();
        
        // أ) التحقق من وضع الصيانة
        if (data && data.maintenance === true) {
            showMaintenanceScreen(data.maintenance_message);
            return; // Stop everything else
        }

        // ب) التحقق من الإشعارات
        if (data && data.broadcast) {
            const message = data.broadcast;
            const lastSeenMsg = localStorage.getItem('last_broadcast_msg');

            if (message !== lastSeenMsg) {
                showBroadcastNotification(message);
                localStorage.setItem('last_broadcast_msg', message);
            }
        }
    } catch (err) {
        console.log('System status check failed:', err);
    }
}

function showMaintenanceScreen(msg) {
    // إخفاء كل شيء
    document.body.innerHTML = '';
    document.body.style.overflow = 'hidden';

    // إظهار شاشة الصيانة
    const screen = document.createElement('div');
    screen.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: #0f172a; color: white;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        z-index: 999999; font-family: 'Segoe UI', sans-serif; text-align: center; padding: 2rem;
    `;
    
    screen.innerHTML = `
        <div style="font-size: 5rem; color: #ef4444; margin-bottom: 2rem;"><i class="fas fa-tools"></i></div>
        <h1 style="font-size: 2.5rem; margin-bottom: 1rem;">النظام تحت الصيانة</h1>
        <p style="font-size: 1.2rem; color: #94a3b8; max-width: 600px; line-height: 1.6;">${msg || 'نقوم ببعض التحديثات الهامة حالياً. سنعود للعمل قريباً.'}</p>
        <div style="margin-top: 3rem; font-size: 0.9rem; color: #475569;">Administrator Access Only</div>
    `;
    
    document.body.appendChild(screen);
}

// ... (keep showBroadcastNotification)

function showBroadcastNotification(msg) {
    // إنشاء عنصر الإشعار ديناميكياً
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #2c3e50, #000);
        color: white;
        padding: 20px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        z-index: 10000;
        border-right: 5px solid #f59e0b;
        max-width: 400px;
        font-family: 'Segoe UI', sans-serif;
        animation: slideInRight 0.5s ease-out;
    `;
    
    notification.innerHTML = `
        <div style="display: flex; gap: 15px; align-items: start;">
            <div style="font-size: 2rem; color: #f59e0b;"><i class="fas fa-bullhorn"></i></div>
            <div>
                <h4 style="margin: 0 0 5px 0; color: #f59e0b;">تنبيه هام</h4>
                <p style="margin: 0; line-height: 1.5; color: #e2e8f0;">${msg}</p>
            </div>
        </div>
        <button onclick="this.parentElement.remove()" style="position: absolute; top: 10px; left: 10px; background: none; border: none; color: #64748b; cursor: pointer; font-size: 1.2rem;">&times;</button>
    `;
    
    document.body.appendChild(notification);
    
    // تشغيل صوت تنبيه
    if (window.SoundManager) {
        window.SoundManager.play('success'); 
    }
}

// إضافة ستايل للتحريك
const style = document.createElement('style');
style.innerHTML = `
@keyframes slideInRight {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}
`;
document.head.appendChild(style);


// تشغيل التحقق
window.addEventListener('DOMContentLoaded', () => {
    // Wait for Offline DB to load (max 2 seconds)
    let attempts = 0;
    const interval = setInterval(() => {
        if (typeof OFFLINE_DB !== 'undefined' || attempts > 20) {
            clearInterval(interval);
            checkActivation();
            checkSystemStatus();
        }
        attempts++;
    }, 100);
});

