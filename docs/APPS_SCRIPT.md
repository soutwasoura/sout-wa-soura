# Apps Script وسيط التطبيق — العقد

EXEC_URL = https://script.google.com/macros/s/AKfycbyG9vPC-wIQke3bgA2IIt814zMTA7018SCEjJdrFwknUxZa_hcAtTXqXXJCuRvmeDiV/exec

## chat
POST، Content-Type: text/plain;charset=utf-8
body: {"action":"chat","device":"<device_id>","messages":[{"role":"user","content":"..."}],"system":"...","lesson_context":"<عنوان + ملخص + الـid مكتوب حرفيًا>"}
resp: {"ok":true,"text":"...","lesson":null|{"id":"...","title":"..."},"used":n,"limit":20}
- lesson بيرجع فقط لو الـid مكتوب حرفيًا جوه lesson_context → لازم أبعت الـid مع العنوان.
- الحد 20 رسالة/يوم لكل جهاز عبر حقل device أو device_id، ويتصفّر يوميًا بتوقيت القاهرة.
- الموديل على السكربت: gemini-3.5-flash-lite.

## auth
body: {"action":"auth","code":"...","code_verifier":"...","redirect_uri":"..."}
resp: {"ok":true,"access_token","refresh_token","expires_in","id_token","user":{"email","name","picture"}}

## refresh
body: {"action":"refresh","refresh_token":"..."} → نفس شكل auth.
