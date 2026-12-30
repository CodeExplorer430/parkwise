<?php
require_once 'db.php';

$refNumber = $_POST['ref_number'];
$timeOut = date('Y-m-d H:i:s');

$sql = "UPDATE parking_duration SET time_out = ? WHERE ref_number = ? AND time_out IS NULL";
$stmt = $conn->prepare($sql);
$stmt->bind_param('ss', $timeOut, $refNumber);
$stmt->execute();

if ($stmt->affected_rows > 0) {
    echo json_encode(['success' => true, 'message' => 'Time-out recorded']);
} else {
    echo json_encode(['success' => false, 'message' => 'No active session found']);
}
?>