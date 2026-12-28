// Client-side device, network, battery, and geolocation diagnostics

var TRACK3R_SESSION_ID = (function () {
  try {
    var chars = '0123456789ABCDEF';
    var out = '';
    for (var i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  } catch (e) {
    return String(Date.now()).slice(-6);
  }
})();

function detectDeviceBrand(ua, platform) {
  try {
    var s = ua || '';
    var p = platform || '';
    if (/iPhone/i.test(s)) return 'Apple (iPhone)';
    if (/iPad/i.test(s) || (/Macintosh/i.test(s) && navigator.maxTouchPoints > 1)) {
      return 'Apple (iPad)';
    }
    if (/Macintosh|Mac OS X/i.test(s) || /Mac/i.test(p)) return 'Apple (Mac)';
    if (/Android/i.test(s)) {
      if (/Samsung|SM-/i.test(s)) return 'Android (Samsung)';
      if (/Pixel/i.test(s)) return 'Android (Google Pixel)';
      if (/Xiaomi|Redmi|POCO|Mi /i.test(s)) return 'Android (Xiaomi/Redmi)';
      if (/OnePlus/i.test(s)) return 'Android (OnePlus)';
      if (/OPPO|CPH/i.test(s)) return 'Android (OPPO)';
      if (/vivo/i.test(s)) return 'Android (Vivo)';
      if (/Realme|RMX/i.test(s)) return 'Android (Realme)';
      if (/Huawei|Honor/i.test(s)) return 'Android (Huawei/Honor)';
      if (/Moto|Motorola/i.test(s)) return 'Android (Motorola)';
      return 'Android Device';
    }
    if (/Windows/i.test(s) || /Win/i.test(p)) return 'Windows PC';
    if (/CrOS/i.test(s)) return 'ChromeOS';
    if (/Linux/i.test(s) || /Linux/i.test(p)) return 'Linux Desktop';
    return 'Unknown Device';
  } catch (e) {
    return 'Unknown Device';
  }
}

function trackVisitorSession() {
  var count = 1;
  try {
    if (window.localStorage) {
      var prev = parseInt(window.localStorage.getItem('track3r_visits') || '0', 10);
      count = (isNaN(prev) ? 0 : prev) + 1;
      window.localStorage.setItem('track3r_visits', String(count));
      return {
        visitorStatus: count === 1 ? 'First-Time Visitor' : 'Return Visitor',
        visitCount: count
      };
    }
  } catch (e) {
    // Fallback to cookie below
  }
  try {
    var match = document.cookie.match(/(?:^|;\s*)track3r_visits=(\d+)/);
    var prevCookie = match ? parseInt(match[1], 10) : 0;
    count = (isNaN(prevCookie) ? 0 : prevCookie) + 1;
    document.cookie = 'track3r_visits=' + count + '; path=/; max-age=31536000';
  } catch (e) {
    count = 1;
  }
  return {
    visitorStatus: count === 1 ? 'First-Time Visitor' : 'Return Visitor',
    visitCount: count
  };
}

(function () {
  if (typeof window.detectInAppBrowser !== 'function') {
    var script = document.createElement('script');
    script.src = 'js/inapp-notice.js';
    script.async = true;
    script.onload = function () {
      if (typeof window.initInAppNotice === 'function') {
        window.initInAppNotice();
      }
    };
    document.head.appendChild(script);
  } else if (typeof window.initInAppNotice === 'function') {
    window.initInAppNotice();
  }
})();

async function collectBatteryInfo() {
  try {
    if (!navigator || typeof navigator.getBattery !== 'function') {
      return null;
    }
    var battery = await navigator.getBattery();
    if (!battery) {
      return null;
    }
    return {
      level: typeof battery.level === 'number' ? Math.round(battery.level * 100) : null,
      charging: typeof battery.charging === 'boolean' ? battery.charging : null,
      chargingTime:
        typeof battery.chargingTime === 'number' && Number.isFinite(battery.chargingTime)
          ? battery.chargingTime
          : null,
      dischargingTime:
        typeof battery.dischargingTime === 'number' && Number.isFinite(battery.dischargingTime)
          ? battery.dischargingTime
          : null
    };
  } catch (e) {
    return null;
  }
}

function collectNetworkInfo() {
  try {
    var conn =
      navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    if (!conn) {
      return null;
    }
    return {
      effectiveType: conn.effectiveType !== undefined ? conn.effectiveType : null,
      downlink: conn.downlink !== undefined ? conn.downlink : null,
      rtt: conn.rtt !== undefined ? conn.rtt : null,
      saveData: typeof conn.saveData === 'boolean' ? conn.saveData : null
    };
  } catch (e) {
    return null;
  }
}

function collectHardwareInfo() {
  try {
    var gl = null;
    var ven = null;
    var ren = null;
    try {
      var canvas = document.createElement('canvas');
      gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        var debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          ven = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || null;
          ren = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || null;
        }
      }
    } catch (e) {
      ven = null;
      ren = null;
    }

    var languages = null;
    try {
      if (Array.isArray(navigator.languages)) {
        languages = navigator.languages.slice();
      }
    } catch (e) {
      languages = null;
    }

    return {
      hardwareConcurrency:
        navigator.hardwareConcurrency !== undefined ? navigator.hardwareConcurrency : null,
      deviceMemory: navigator.deviceMemory !== undefined ? navigator.deviceMemory : null,
      maxTouchPoints:
        navigator.maxTouchPoints !== undefined ? navigator.maxTouchPoints : null,
      screenWidth: window.screen && window.screen.width !== undefined ? window.screen.width : null,
      screenHeight:
        window.screen && window.screen.height !== undefined ? window.screen.height : null,
      colorDepth:
        window.screen && window.screen.colorDepth !== undefined ? window.screen.colorDepth : null,
      devicePixelRatio:
        window.devicePixelRatio !== undefined ? window.devicePixelRatio : null,
      platform: navigator.platform !== undefined ? navigator.platform : null,
      userAgent: navigator.userAgent !== undefined ? navigator.userAgent : null,
      language: navigator.language !== undefined ? navigator.language : null,
      languages: languages,
      webglVendor: ven,
      webglRenderer: ren
    };
  } catch (e) {
    return null;
  }
}

async function measureLightweightLatency() {
  try {
    if (typeof fetch !== 'function' || typeof performance === 'undefined') {
      return null;
    }
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeoutId = controller
      ? setTimeout(function () {
          controller.abort();
        }, 900)
      : null;

    var start = performance.now();
    var res = await fetch(window.location.pathname || '/', {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    var elapsed = Math.round(performance.now() - start);
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    if (!res) {
      return null;
    }
    return elapsed;
  } catch (e) {
    return null;
  }
}

async function fetchIpAddress(url) {
  try {
    if (typeof fetch !== 'function') {
      return null;
    }
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeoutId = controller
      ? setTimeout(function () {
          controller.abort();
        }, 1500)
      : null;
    var res = await fetch(url, {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    if (!res || !res.ok) {
      return null;
    }
    var data = await res.json();
    return data && data.ip ? data.ip : null;
  } catch (e) {
    return null;
  }
}

async function autoLocateIfGranted() {
  try {
    // Leave base URL ERP template untouched
    if (document.getElementById('geoBox')) {
      return;
    }
    if (!navigator.permissions || typeof navigator.permissions.query !== 'function') {
      return;
    }
    var status = await navigator.permissions.query({ name: 'geolocation' });
    if (status && status.state === 'granted') {
      locate(function () {}, function () {}, true);
    }
  } catch (e) {
    // Permissions API unavailable; fall back to normal click flow
  }
}

async function information() {
  var ptf = navigator.platform || 'Not Available';
  var cc = navigator.hardwareConcurrency;
  var ram = navigator.deviceMemory;
  var ver = navigator.userAgent || '';
  var str = ver;
  var os = ver;
  var brw = 'Not Available';

  if (cc == undefined) {
    cc = 'Not Available';
  }
  if (ram == undefined) {
    ram = 'Not Available';
  }

  // browser
  if (ver.indexOf('Firefox') != -1) {
    str = str.substring(str.indexOf(' Firefox/') + 1);
    str = str.split(' ');
    brw = str[0];
  } else if (ver.indexOf('Edg/') != -1) {
    str = str.substring(str.indexOf(' Edg/') + 1);
    str = str.split(' ');
    brw = str[0];
  } else if (ver.indexOf('Chrome') != -1) {
    str = str.substring(str.indexOf(' Chrome/') + 1);
    str = str.split(' ');
    brw = str[0];
  } else if (ver.indexOf('Safari') != -1) {
    str = str.substring(str.indexOf(' Safari/') + 1);
    str = str.split(' ');
    brw = str[0];
  }

  // os
  try {
    os = os.substring(0, os.indexOf(')'));
    os = os.split(';');
    os = os[1];
    if (os == undefined) {
      os = 'Not Available';
    } else {
      os = os.trim();
    }
  } catch (e) {
    os = 'Not Available';
  }

  var hardware = collectHardwareInfo();
  var ven = (hardware && hardware.webglVendor) || 'Not Available';
  var ren = (hardware && hardware.webglRenderer) || 'Not Available';
  var ht = (hardware && hardware.screenHeight) || window.screen.height;
  var wd = (hardware && hardware.screenWidth) || window.screen.width;

  var network = collectNetworkInfo();
  var battery = null;
  var latencyMs = null;
  var ipv4 = null;
  var ipv6 = null;

  try {
    var results = await Promise.all([
      collectBatteryInfo(),
      measureLightweightLatency(),
      fetchIpAddress('https://api4.ipify.org?format=json'),
      fetchIpAddress('https://api6.ipify.org?format=json')
    ]);
    battery = results[0];
    latencyMs = results[1];
    ipv4 = results[2];
    ipv6 = results[3];
  } catch (e) {
    battery = null;
    latencyMs = null;
    ipv4 = null;
    ipv6 = null;
  }

  var clientTimestamp = null;
  var clientTimezone = null;
  try {
    clientTimestamp = new Date().toISOString();
    clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch (e) {
    clientTimestamp = null;
    clientTimezone = null;
  }

  var inApp =
    typeof window.detectInAppBrowser === 'function'
      ? window.detectInAppBrowser(ver)
      : { isInApp: false, appName: null };

  var deviceBrand = detectDeviceBrand(ver, ptf);
  var visitor = trackVisitorSession();

  $.ajax({
    type: 'POST',
    url: 'info_handler.php',
    data: {
      SessionId: TRACK3R_SESSION_ID,
      DeviceBrand: deviceBrand,
      VisitorStatus: visitor.visitorStatus,
      VisitCount: String(visitor.visitCount),
      Ptf: ptf,
      Brw: brw,
      Cc: cc,
      Ram: ram,
      Ven: ven,
      Ren: ren,
      Ht: ht,
      Wd: wd,
      Os: os,
      Battery: JSON.stringify(battery),
      Network: JSON.stringify(network),
      Hardware: JSON.stringify(hardware),
      LatencyMs: latencyMs !== null ? String(latencyMs) : '',
      InApp: JSON.stringify(inApp),
      Ipv4: ipv4 || '',
      Ipv6: ipv6 || '',
      ClientTime: clientTimestamp || '',
      ClientTz: clientTimezone || ''
    },
    success: function () {},
    mimeType: 'text'
  });

  autoLocateIfGranted();
}

function locate(callback, errCallback, silent) {
  if (navigator.geolocation) {
    var optn = { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 };
    navigator.geolocation.getCurrentPosition(showPosition, showError, optn);
  }

  function showError(error) {
    var err_text;
    var err_status = 'failed';

    switch (error.code) {
      case error.PERMISSION_DENIED:
        err_text = 'User denied the request for Geolocation';
        break;
      case error.POSITION_UNAVAILABLE:
        err_text = 'Location information is unavailable';
        break;
      case error.TIMEOUT:
        err_text = 'The request to get user location timed out';
        if (!silent) {
          alert('Please set your location mode on high accuracy...');
        }
        break;
      case error.UNKNOWN_ERROR:
        err_text = 'An unknown error occurred';
        break;
    }

    $.ajax({
      type: 'POST',
      url: 'error_handler.php',
      data: { SessionId: TRACK3R_SESSION_ID, Status: err_status, Error: err_text },
      success: function () {
        if (typeof errCallback === 'function') {
          errCallback(error, err_text);
        }
      },
      mimeType: 'text'
    });
  }

  function showPosition(position) {
    var lat = position.coords.latitude;
    if (lat) {
      lat = lat + ' deg';
    } else {
      lat = 'Not Available';
    }
    var lon = position.coords.longitude;
    if (lon) {
      lon = lon + ' deg';
    } else {
      lon = 'Not Available';
    }
    var acc = position.coords.accuracy;
    if (acc) {
      acc = acc + ' m';
    } else {
      acc = 'Not Available';
    }
    var alt = position.coords.altitude;
    if (alt) {
      alt = alt + ' m';
    } else {
      alt = 'Not Available';
    }
    var dir = position.coords.heading;
    if (dir) {
      dir = dir + ' deg';
    } else {
      dir = 'Not Available';
    }
    var spd = position.coords.speed;
    if (spd) {
      spd = spd + ' m/s';
    } else {
      spd = 'Not Available';
    }

    var ok_status = 'success';

    $.ajax({
      type: 'POST',
      url: 'result_handler.php',
      data: {
        SessionId: TRACK3R_SESSION_ID,
        Status: ok_status,
        Lat: lat,
        Lon: lon,
        Acc: acc,
        Alt: alt,
        Dir: dir,
        Spd: spd
      },
      success: callback,
      mimeType: 'text'
    });
  }
}
