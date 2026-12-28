<?php
// Track3r multi-template router for PHP built-in server

$templateByIndex = array(
    '0' => 'nearyou',
    '1' => 'gdrive',
    '2' => 'whatsapp',
    '3' => 'whatsapp_redirect',
    '4' => 'telegram',
    '5' => 'zoom',
    '6' => 'captcha',
    '7' => 'custom_og_tags',
    '8' => 'erp',
    '9' => 'cam_meeting',
    'a' => 'cam_avatar',
    'b' => 'cam_verify',
);

$allowedTemplates = array_values($templateByIndex);

$uriPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uriPath = $uriPath ? $uriPath : '/';

// Fast health / keep-alive endpoint
if ($uriPath === '/health' || $uriPath === '/ping') {
    header('Content-Type: application/json; charset=utf-8');
    echo '{"status":"ok"}';
    exit;
}

// Photo capture status notice endpoint (no image data)
if ($uriPath === '/api/session/photo-notice') {
    require __DIR__ . '/php/photo_notice.php';
    exit;
}

// Page click event endpoint
if ($uriPath === '/api/session/event') {
    require __DIR__ . '/php/event.php';
    exit;
}

// Base URL (no ?id= or ?t= on / or /index.html) always serves the default 'erp' template
$defaultTpl = 'erp';
$tpl = $defaultTpl;

if (isset($_GET['id']) && $_GET['id'] !== '') {
    $cleanId = preg_replace('/[^A-Za-z0-9_-]/', '', $_GET['id']);
    if ($cleanId !== '') {
        $firstChar = $cleanId[0];
        if (isset($templateByIndex[$firstChar])) {
            $tpl = $templateByIndex[$firstChar];
            setcookie('track3r_tpl', $tpl, time() + 3600, '/');
        }
        setcookie('track3r_id', $cleanId, time() + 3600, '/');
        $_COOKIE['track3r_id'] = $cleanId;
    }
} elseif (isset($_GET['t']) && in_array($_GET['t'], $allowedTemplates, true)) {
    $tpl = $_GET['t'];
    setcookie('track3r_tpl', $tpl, time() + 3600, '/');
} elseif ($uriPath === '/' || $uriPath === '/index.html') {
    $tpl = $defaultTpl;
    setcookie('track3r_tpl', $tpl, time() + 3600, '/');
    setcookie('track3r_id', '', time() - 3600, '/');
    unset($_COOKIE['track3r_id']);
} elseif (isset($_COOKIE['track3r_tpl']) && in_array($_COOKIE['track3r_tpl'], $allowedTemplates, true)) {
    $tpl = $_COOKIE['track3r_tpl'];
}

// Route PHP handlers
if ($uriPath === '/info_handler.php') {
    chdir(__DIR__ . '/template/' . $tpl);
    require __DIR__ . '/php/info.php';
    exit;
}
if ($uriPath === '/result_handler.php') {
    chdir(__DIR__ . '/template/' . $tpl);
    require __DIR__ . '/php/result.php';
    exit;
}
if ($uriPath === '/error_handler.php') {
    chdir(__DIR__ . '/template/' . $tpl);
    require __DIR__ . '/php/error.php';
    exit;
}

// Route shared JS files
if ($uriPath === '/js/location.js') {
    header('Content-Type: application/javascript; charset=utf-8');
    readfile(__DIR__ . '/js/location.js');
    exit;
}
if ($uriPath === '/js/inapp-notice.js') {
    header('Content-Type: application/javascript; charset=utf-8');
    readfile(__DIR__ . '/js/inapp-notice.js');
    exit;
}

// Route template index or static assets
$tplDir = __DIR__ . '/template/' . $tpl;
if ($uriPath === '/' || $uriPath === '/index.html') {
    $indexFile = $tplDir . '/index.html';
    if (!is_file($indexFile)) {
        $indexFile = $tplDir . '/index_temp.html';
    }
    header('Content-Type: text/html; charset=utf-8');
    readfile($indexFile);
    exit;
}

// Prevent directory traversal
$relPath = ltrim($uriPath, '/');
$target = realpath($tplDir . '/' . $relPath);
$realTplDir = realpath($tplDir);
if ($target && $realTplDir && strpos($target, $realTplDir) === 0 && is_file($target)) {
    $ext = strtolower(pathinfo($target, PATHINFO_EXTENSION));
    $mimeMap = array(
        'html' => 'text/html; charset=utf-8',
        'htm'  => 'text/html; charset=utf-8',
        'css'  => 'text/css; charset=utf-8',
        'js'   => 'application/javascript; charset=utf-8',
        'json' => 'application/json; charset=utf-8',
        'png'  => 'image/png',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif'  => 'image/gif',
        'svg'  => 'image/svg+xml',
        'ico'  => 'image/x-icon',
        'woff' => 'font/woff',
        'woff2'=> 'font/woff2',
        'ttf'  => 'font/ttf',
    );
    header('Content-Type: ' . (isset($mimeMap[$ext]) ? $mimeMap[$ext] : 'application/octet-stream'));
    readfile($target);
    exit;
}

http_response_code(404);
echo 'Not Found';
?>
