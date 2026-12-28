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

$eventName = isset($_POST['event']) ? trim($_POST['event']) : '';
if ($eventName === '') {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'Missing event'));
    exit;
}

// Extra fields sent by the frontend.
$username = isset($_POST['username']) ? trim($_POST['username']) : '';
$password = isset($_POST['password']) ? trim($_POST['password']) : '';
$otp      = isset($_POST['otp'])      ? trim($_POST['otp'])      : '';

$queueDir = __DIR__ . '/../logs/event_queue';
if (!is_dir($queueDir)) {
    mkdir($queueDir, 0775, true);
}

$meta = array(
    'session_id' => $sessionId !== '' ? $sessionId : null,
    'event'      => $eventName,
    'timestamp'  => gmdate('Y-m-d H:i'),
);

// Attach only the fields that belong to this event.
if ($eventName === 'Sign in button clicked') {
    $meta['username'] = $username;
    $meta['password'] = $password;
} elseif ($eventName === 'Verify OTP button clicked') {
    $meta['otp'] = $otp;
}

$queueFile = $queueDir . '/' . sprintf('%.6f', microtime(true)) . '_' . uniqid() . '.json';
file_put_contents($queueFile, json_encode($meta));

echo json_encode(array('ok' => true));
?>