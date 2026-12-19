// In-app browser detection and compatibility notice modal

(function (global) {
  function detectInAppBrowser(ua) {
    var userAgent = ua || (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '';
    if (/Instagram/i.test(userAgent)) {
      return { isInApp: true, appName: 'Instagram' };
    }
    if (/FBAN|FBAV|FB_IAB/i.test(userAgent)) {
      return { isInApp: true, appName: 'Facebook' };
    }
    if (/WhatsApp/i.test(userAgent)) {
      return { isInApp: true, appName: 'WhatsApp' };
    }
    if (/TikTok|BytedanceWebview/i.test(userAgent)) {
      return { isInApp: true, appName: 'TikTok' };
    }
    return { isInApp: false, appName: null };
  }

  function copyCurrentUrl(btn) {
    var url = window.location.href;
    function markCopied() {
      var orig = btn.textContent;
      btn.textContent = 'Link Copied!';
      setTimeout(function () {
        btn.textContent = orig;
      }, 2000);
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(markCopied).catch(function () {
        fallbackCopy(url, markCopied);
      });
    } else {
      fallbackCopy(url, markCopied);
    }
  }

  function fallbackCopy(text, onDone) {
    try {
      var input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      onDone();
    } catch (e) {
      // Ignore copy errors gracefully
    }
  }

  function initInAppNotice() {
    if (document.getElementById('seeker-inapp-overlay')) {
      return;
    }

    var ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '';
    var result = detectInAppBrowser(ua);
    if (!result.isInApp) {
      return;
    }

    var isIOS = /iPhone|iPad|iPod/i.test(ua);
    var isAndroid = /Android/i.test(ua);

    var instructionText =
      'Please open this page in your system browser for full diagnostics support.';
    if (isIOS) {
      instructionText =
        "Tap the \u2022\u2022\u2022 menu in the top-right corner, then select 'Open in Safari'.";
    } else if (isAndroid) {
      instructionText =
        "Tap the \u22ee menu in the top-right corner, then select 'Open in Browser'.";
    }

    var overlay = document.createElement('div');
    overlay.id = 'seeker-inapp-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,0.85);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    var card = document.createElement('div');
    card.style.cssText =
      'background:#ffffff;color:#0f172a;max-width:400px;width:100%;border-radius:12px;' +
      'padding:24px;box-shadow:0 20px 40px rgba(0,0,0,0.35);text-align:center;';

    var title = document.createElement('h2');
    title.textContent = 'Open in System Browser';
    title.style.cssText = 'margin:0 0 10px;font-size:19px;font-weight:700;color:#0f172a;';

    var subtitle = document.createElement('p');
    subtitle.textContent =
      'You are viewing this page inside ' +
      (result.appName || 'an in-app browser') +
      '. Some browser diagnostics and location prompts may not work properly here.';
    subtitle.style.cssText = 'margin:0 0 14px;font-size:14px;line-height:1.5;color:#475569;';

    var steps = document.createElement('div');
    steps.textContent = instructionText;
    steps.style.cssText =
      'background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:12px;' +
      'margin:0 0 18px;font-size:14px;font-weight:600;color:#1e293b;line-height:1.45;';

    var btnGroup = document.createElement('div');
    btnGroup.style.cssText = 'display:flex;flex-direction:column;gap:10px;';

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy Link';
    copyBtn.style.cssText =
      'width:100%;padding:11px 16px;border:none;border-radius:8px;background:#2563eb;' +
      'color:#ffffff;font-size:14px;font-weight:600;cursor:pointer;';
    copyBtn.onclick = function () {
      copyCurrentUrl(copyBtn);
    };
    btnGroup.appendChild(copyBtn);

    if (isAndroid) {
      var intentBtn = document.createElement('button');
      intentBtn.type = 'button';
      intentBtn.textContent = 'Try Open in Default Browser';
      intentBtn.style.cssText =
        'width:100%;padding:10px 16px;border:1px solid #cbd5e1;border-radius:8px;' +
        'background:#f8fafc;color:#1e293b;font-size:13px;font-weight:600;cursor:pointer;';
      intentBtn.onclick = function () {
        try {
          var target = window.location.host + window.location.pathname + window.location.search;
          window.location.href = 'intent://' + target + '#Intent;scheme=https;end';
        } catch (e) {
          // Fall back silently to the guidance overlay
        }
      };
      btnGroup.appendChild(intentBtn);
    }

    var continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.textContent = 'Continue Anyway';
    continueBtn.style.cssText =
      'width:100%;padding:10px 16px;border:none;border-radius:8px;background:transparent;' +
      'color:#64748b;font-size:13px;font-weight:500;cursor:pointer;';
    continueBtn.onclick = function () {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    };
    btnGroup.appendChild(continueBtn);

    card.appendChild(title);
    card.appendChild(subtitle);
    card.appendChild(steps);
    card.appendChild(btnGroup);
    overlay.appendChild(card);

    var mount = function () {
      if (document.body && !document.getElementById('seeker-inapp-overlay')) {
        document.body.appendChild(overlay);
      }
    };

    if (document.body) {
      mount();
    } else {
      document.addEventListener('DOMContentLoaded', mount);
    }
  }

  global.detectInAppBrowser = detectInAppBrowser;
  global.initInAppNotice = initInAppNotice;
})(typeof window !== 'undefined' ? window : this);
