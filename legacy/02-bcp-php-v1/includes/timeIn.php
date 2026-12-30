<?php
require_once 'db_connection.php';

$refNumber = $_POST['ref_number'];
$slotId = $_POST['slot_id'];
$type = $_POST['vehicle_type'];
$timeIn = date('Y-m-d H:i:s');

$sql = "INSERT INTO parking_duration (ref_number, vehicle_type, slot_id, time_in) VALUES (?, ?, ?, ?)";
$stmt = $conn->prepare($sql);
$stmt->bind_param('ssis', $refNumber, $type, $slotId, $timeIn);
$stmt->execute();

echo json_encode(['success' => true, 'message' => 'Time-in recorded']);
?>
