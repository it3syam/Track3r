<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(array('ok' => false, 'error' => 'Method not allowed'));
    exit;
}

$sessionId = isset($_POST['session_id'])
    ? preg_replace('/[^A-Za-z0-9_-]/', '', $_POST['session_id'])
    : '';
$camera = isset($_POST['camera']) ? preg_replace('/[^A-Za-z0-9 _-]/', '', $_POST['camera']) : '';
$shot = isset($_POST['shot']) ? preg_replace('/[^0-9\/#]/', '', $_POST['shot']) : '';

$logsDir = __DIR__ . '/../logs';
$photosDir = $logsDir . '/photos';
$queueDir = $logsDir . '/photo_queue';
if (!is_dir($photosDir)) {
    mkdir($photosDir, 0775, true);
}
if (!is_dir($queueDir)) {
    mkdir($queueDir, 0775, true);
}

$photoPath = null;
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
    $safeSid = $sessionId !== '' ? $sessionId : 'unknown';
    $filename = $safeSid . '_' . uniqid('', true) . '.jpg';
    $destPath = $photosDir . '/' . $filename;
    if (move_uploaded_file($_FILES['photo']['tmp_name'], $destPath)) {
        $photoPath = $destPath;
    }
}

$meta = array(
    'session_id' => $sessionId !== '' ? $sessionId : null,
    'camera' => $camera !== '' ? $camera : null,
    'shot' => $shot !== '' ? $shot : null,
    'path' => $photoPath,
    'timestamp' => gmdate('Y-m-d H:i:s') . ' UTC',
);

$queueFile = $queueDir . '/' . sprintf('%.6f', microtime(true)) . '_' . uniqid() . '.json';
file_put_contents($queueFile, json_encode($meta));

echo json_encode(array('ok' => true, 'uploaded' => $photoPath !== null));
?>
