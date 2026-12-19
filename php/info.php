<?php
header('Content-Type: text/html');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  exit;
}

function getUserIP()
{
  // Assumption: On Render, the app sits behind a single trusted reverse proxy
  // that appends/forwards the real client IP in X-Forwarded-For. Taking the
  // leftmost valid non-private IP is acceptable for this deployment model, but
  // X-Forwarded-For should NOT be blindly trusted in general-purpose setups
  // where clients can reach the origin directly.
  if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
    $forwardedList = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
    foreach ($forwardedList as $candidate) {
      $candidate = trim($candidate);
      if (filter_var($candidate, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        return $candidate;
      }
    }
  }

  if (!empty($_SERVER['HTTP_CF_CONNECTING_IP']) && filter_var($_SERVER['HTTP_CF_CONNECTING_IP'], FILTER_VALIDATE_IP)) {
    return $_SERVER['HTTP_CF_CONNECTING_IP'];
  }

  if (!empty($_SERVER['HTTP_X_REAL_IP']) && filter_var($_SERVER['HTTP_X_REAL_IP'], FILTER_VALIDATE_IP)) {
    return $_SERVER['HTTP_X_REAL_IP'];
  }

  return isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'Unknown';
}

function decodeJsonField($key)
{
  if (!isset($_POST[$key]) || $_POST[$key] === '' || $_POST[$key] === 'null') {
    return null;
  }
  $decoded = json_decode($_POST[$key], true);
  return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
}

$ptf = isset($_POST['Ptf']) ? $_POST['Ptf'] : 'Not Available';
$brw = isset($_POST['Brw']) ? $_POST['Brw'] : 'Not Available';
$cc  = isset($_POST['Cc'])  ? $_POST['Cc']  : 'Not Available';
$ram = isset($_POST['Ram']) ? $_POST['Ram'] : 'Not Available';
$ven = isset($_POST['Ven']) ? $_POST['Ven'] : 'Not Available';
$ren = isset($_POST['Ren']) ? $_POST['Ren'] : 'Not Available';
$ht  = isset($_POST['Ht'])  ? $_POST['Ht']  : 'Not Available';
$wd  = isset($_POST['Wd'])  ? $_POST['Wd']  : 'Not Available';
$os  = isset($_POST['Os'])  ? $_POST['Os']  : 'Not Available';

$ip = getUserIP();
$linkId = isset($_COOKIE['track3r_id']) ? preg_replace('/[^A-Za-z0-9_-]/', '', $_COOKIE['track3r_id']) : null;
$sessionId = isset($_POST['SessionId']) ? preg_replace('/[^A-Za-z0-9_-]/', '', $_POST['SessionId']) : null;
$deviceBrand = isset($_POST['DeviceBrand']) && $_POST['DeviceBrand'] !== '' ? $_POST['DeviceBrand'] : 'Unknown';
$visitorStatus = isset($_POST['VisitorStatus']) && $_POST['VisitorStatus'] !== '' ? $_POST['VisitorStatus'] : 'First-Time Visitor';
$visitCount = isset($_POST['VisitCount']) && is_numeric($_POST['VisitCount']) ? intval($_POST['VisitCount']) : 1;

$ipVersion = 'Unknown';
if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
  $ipVersion = 'IPv6';
} elseif (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
  $ipVersion = 'IPv4';
}

$clientIpv4 = (isset($_POST['Ipv4']) && filter_var($_POST['Ipv4'], FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) ? $_POST['Ipv4'] : null;
$clientIpv6 = (isset($_POST['Ipv6']) && filter_var($_POST['Ipv6'], FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) ? $_POST['Ipv6'] : null;

if (!$clientIpv4 && $ipVersion === 'IPv4') {
  $clientIpv4 = $ip;
}
if (!$clientIpv6 && $ipVersion === 'IPv6') {
  $clientIpv6 = $ip;
}

$sourcePort = null;
if (!empty($_SERVER['HTTP_X_FORWARDED_SOURCE_PORT'])) {
  $sourcePort = $_SERVER['HTTP_X_FORWARDED_SOURCE_PORT'];
} elseif (!empty($_SERVER['HTTP_X_REAL_PORT'])) {
  $sourcePort = $_SERVER['HTTP_X_REAL_PORT'];
} elseif (isset($_SERVER['REMOTE_PORT'])) {
  $sourcePort = strval($_SERVER['REMOTE_PORT']);
}

$serverTimestamp = gmdate('Y-m-d H:i:s') . ' UTC';
$clientTime = isset($_POST['ClientTime']) && $_POST['ClientTime'] !== '' ? $_POST['ClientTime'] : null;
$clientTz = isset($_POST['ClientTz']) && $_POST['ClientTz'] !== '' ? $_POST['ClientTz'] : null;
$rawXff = !empty($_SERVER['HTTP_X_FORWARDED_FOR']) ? $_SERVER['HTTP_X_FORWARDED_FOR'] : null;

$latencyMs = null;
if (isset($_POST['LatencyMs']) && $_POST['LatencyMs'] !== '' && is_numeric($_POST['LatencyMs'])) {
  $latencyMs = intval($_POST['LatencyMs']);
}

$data = array(
  'session_id' => $sessionId,
  'link_id' => $linkId,
  'device_brand' => $deviceBrand,
  'visitor_status' => $visitorStatus,
  'visit_count' => $visitCount,
  'server_timestamp' => $serverTimestamp,
  'client_timestamp' => $clientTime,
  'client_timezone' => $clientTz,
  'platform' => $ptf,
  'browser' => $brw,
  'cores' => $cc,
  'ram' => $ram,
  'vendor' => $ven,
  'render' => $ren,
  'ip' => $ip,
  'ip_version' => $ipVersion,
  'ipv4' => $clientIpv4,
  'ipv6' => $clientIpv6,
  'source_port' => $sourcePort,
  'x_forwarded_for' => $rawXff,
  'browser' => $brw,
  'cores' => $cc,
  'ram' => $ram,
  'vendor' => $ven,
  'render' => $ren,
  'ip' => $ip,
  'ht' => $ht,
  'wd' => $wd,
  'os' => $os,
  'battery' => decodeJsonField('Battery'),
  'network' => decodeJsonField('Network'),
  'hardware' => decodeJsonField('Hardware'),
  'latency_ms' => $latencyMs,
  'in_app' => decodeJsonField('InApp')
);

$json_data = json_encode($data);

$f = fopen('../../logs/info.txt', 'w+');
fwrite($f, $json_data);
fclose($f);
?>
