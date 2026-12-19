<?php
header('Content-Type: text/html');
{
  $session_id = isset($_POST['SessionId']) ? preg_replace('/[^A-Za-z0-9_-]/', '', $_POST['SessionId']) : null;
  $err_status = $_POST['Status'];
  $err_text = $_POST['Error'];

  $f = fopen('../../logs/result.txt', 'w+');

  $data = array('session_id' => $session_id, 'status' => $err_status, 'error' => $err_text);
  $json_data = json_encode($data);
  fwrite($f, $json_data);
  fclose($f);
}
?>
