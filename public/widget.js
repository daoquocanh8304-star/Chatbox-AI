/* ============================================================
 * ChatAI Platform — Script nhúng widget chatbot
 * Cách dùng: dán đoạn sau vào website của bạn (trước </body>):
 *   <script src="https://YOUR_DOMAIN/widget.js" data-key="chatai_pk_..." async></script>
 *   (dùng KHÓA CÔNG KHAI pk_ — không bao giờ dán khóa bí mật sk_ vào HTML)
 * ============================================================ */
(function () {
  "use strict";

  // Chống nhúng trùng (nếu script bị thêm 2 lần)
  if (window.__chataiWidgetLoaded) return;
  window.__chataiWidgetLoaded = true;

  // Tìm thẻ <script> hiện tại để lấy origin + data-key
  var script =
    document.currentScript ||
    (function () {
      var all = document.getElementsByTagName("script");
      for (var i = all.length - 1; i >= 0; i--) {
        if (all[i].src && all[i].src.indexOf("widget.js") !== -1) return all[i];
      }
      return null;
    })();

  if (!script) return;

  var origin = new URL(script.src).origin;
  var key = script.getAttribute("data-key") || script.getAttribute("data-api-key") || "";
  var z = 2147483000;

  // ---- CSS ----
  var style = document.createElement("style");
  style.textContent =
    ".chatai-bubble{position:fixed;bottom:24px;right:24px;width:56px;height:56px;border:none;border-radius:50%;" +
    "background:linear-gradient(135deg,#2563eb,#1d4ed8);box-shadow:0 8px 24px rgba(37,99,235,.4);cursor:pointer;" +
    "display:flex;align-items:center;justify-content:center;z-index:" + z + ";transition:transform .2s ease;}" +
    ".chatai-bubble:hover{transform:scale(1.08);}" +
    ".chatai-bubble:active{transform:scale(.95);}" +
    ".chatai-bubble svg{width:26px;height:26px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}" +
    ".chatai-frame{position:fixed;bottom:92px;right:24px;width:380px;height:600px;max-height:calc(100vh - 120px);" +
    "border:none;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.18);z-index:" + z + ";background:#fff;" +
    "opacity:0;transform:translateY(16px) scale(.98);pointer-events:none;transition:opacity .22s ease,transform .22s ease;}" +
    ".chatai-frame.chatai-open{opacity:1;transform:translateY(0) scale(1);pointer-events:auto;}" +
    "@media (max-width:480px){.chatai-frame{width:calc(100vw - 24px);right:12px;height:72vh;bottom:84px;}" +
    ".chatai-bubble{bottom:16px;right:16px;}}";
  document.head.appendChild(style);

  // ---- Iframe panel ----
  var frame = document.createElement("iframe");
  frame.className = "chatai-frame";
  frame.title = "Chat hỗ trợ AI";
  frame.src = origin + "/embed" + (key ? "?key=" + encodeURIComponent(key) : "");
  frame.setAttribute("allow", "clipboard-write");
  document.body.appendChild(frame);

  // ---- Bubble ----
  var ICON_CHAT =
    '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var bubble = document.createElement("button");
  bubble.className = "chatai-bubble";
  bubble.setAttribute("aria-label", "Mở chat hỗ trợ");
  bubble.innerHTML = ICON_CHAT;
  document.body.appendChild(bubble);

  var open = false;
  function setOpen(next) {
    open = next;
    if (open) {
      frame.classList.add("chatai-open");
      bubble.innerHTML = ICON_CLOSE;
      bubble.setAttribute("aria-label", "Đóng chat");
    } else {
      frame.classList.remove("chatai-open");
      bubble.innerHTML = ICON_CHAT;
      bubble.setAttribute("aria-label", "Mở chat hỗ trợ");
    }
  }

  bubble.addEventListener("click", function () {
    setOpen(!open);
  });

  // Widget bên trong iframe yêu cầu đóng (nút X)
  window.addEventListener("message", function (e) {
    if (e.origin !== origin) return;
    if (e.data && e.data.type === "chatai:close") setOpen(false);
  });
})();
