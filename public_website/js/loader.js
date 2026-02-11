// =====================================
// 9. التحقق من تحميل نظام الحماية
// =====================================
(function ensureSecurityLoaded() {
    // 1. Inject Modal if missing (UI Protection)
    if (!document.getElementById('activation-modal')) {
        const modalHTML = `
            <div id="activation-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: #1a1a2e; z-index: 10000; flex-direction: column; justify-content: center; align-items: center; color: white; backdrop-filter: blur(10px);">
                <div style="background: rgba(45, 45, 68, 0.9); padding: 3rem; border-radius: 20px; text-align: center; box-shadow: 0 0 50px rgba(99, 102, 241, 0.2); max-width: 500px; width: 90%; border: 1px solid rgba(255,255,255,0.1);">
                    <div style="font-size: 4rem; color: #6366f1; margin-bottom: 1rem;"><i class="fas fa-lock"></i></div>
                    <h2 style="margin-bottom: 1rem; font-size: 2rem;">التفعيل مطلوب</h2>
                    <p style="color: #a6adbb; margin-bottom: 2rem;">هذا البرنامج محمي. يرجى إدخال كود التفعيل الخاص بك للمتابعة.</p>
                    
                    <input type="text" id="activation-code" placeholder="XXXX-XXXX-XXXX-XXXX" style="width: 100%; padding: 15px; border-radius: 10px; border: 2px solid #444; background: #181825; color: white; font-size: 1.2rem; text-align: center; margin-bottom: 1rem; outline: none; text-transform: uppercase;">
                    
                    <p id="activation-error" style="color: #ef4444; display: none; margin-bottom: 1rem;">الكود غير صحيح</p>
                    
                    <button id="activation-btn" onclick="attemptActivate()" style="background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none; padding: 15px 40px; border-radius: 10px; font-size: 1.2rem; cursor: pointer; transition: 0.3s; width: 100%; margin-bottom: 2rem; font-weight: bold;">تفعيل البرنامج</button>
                    
                    <div style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1.5rem;">
                        <p style="font-size: 0.9rem; color: #a6adbb; margin-bottom: 1rem;">ليس لديك مفتاح؟ تواصل معنا:</p>
                        <div style="display: flex; justify-content: center; gap: 15px;">
                            <a href="https://wa.me/967782460146" id="link-whatsapp" target="_blank" style="width: 50px; height: 50px; background: #25D366; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; text-decoration: none; transition: 0.3s; font-size: 1.6rem; box-shadow: 0 5px 15px rgba(37, 211, 102, 0.3);" title="WhatsApp"><i class="fab fa-whatsapp"></i></a>
                            <a href="mailto:elogic1001@gmail.com" id="link-email" style="width: 50px; height: 50px; background: #EA4335; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; text-decoration: none; transition: 0.3s; font-size: 1.6rem; box-shadow: 0 5px 15px rgba(234, 67, 53, 0.3);" title="Email"><i class="fas fa-envelope"></i></a>
                            <a href="https://elogic1001.github.io/logicily/" id="link-website" target="_blank" style="width: 50px; height: 50px; background: #3b82f6; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; text-decoration: none; transition: 0.3s; font-size: 1.6rem; box-shadow: 0 5px 15px rgba(59, 130, 246, 0.3);" title="Visit Website"><i class="fas fa-globe"></i></a>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    function loadScript(src, callback) {
        // Check if script already exists
        const scripts = document.getElementsByTagName('script');
        for (let i = 0; i < scripts.length; i++) {
            if (scripts[i].src.includes(src)) {
                if (callback) callback();
                return;
            }
        }
        
        const script = document.createElement('script');
        script.src = src;
        script.onload = callback;
        document.body.appendChild(script);
    }

    // Load Offline DB first, then Security
    loadScript('js/offline_db.js', function() {
        loadScript('js/security.js');
    });
})();
