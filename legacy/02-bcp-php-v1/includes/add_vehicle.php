<?php

include 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Sanitize and validate inputs
    $plateNo = filter_input(INPUT_POST, 'plateNo', FILTER_SANITIZE_STRING);
    $color = filter_input(INPUT_POST, 'vehicleColor', FILTER_SANITIZE_STRING);
    $brand = filter_input(INPUT_POST, 'vehicleBrand', FILTER_SANITIZE_STRING);
    $model = filter_input(INPUT_POST, 'vehicleModel', FILTER_SANITIZE_STRING);
    $type = filter_input(INPUT_POST, 'vehicleType', FILTER_SANITIZE_STRING);

    // Ensure required fields are not empty
    if (empty($plateNo) || empty($type)) {
        http_response_code(400); // Bad Request
        echo json_encode(["status" => "error", "message" => "Missing required fields: plate number or type"]);
        exit();
    }

    try {
        // Insert data into database
        $sql = "INSERT INTO vehicles (plate_no, color, brand, model, type) 
                VALUES (:plateNo, :color, :brand, :model, :type)";
        $stmt = $pdo->prepare($sql);
        $stmt->bindParam(':plateNo', $plateNo);
        $stmt->bindParam(':color', $color);
        $stmt->bindParam(':brand', $brand);
        $stmt->bindParam(':model', $model);
        $stmt->bindParam(':type', $type);

        $stmt->execute();

        // Return success response
        header('Content-Type: application/json');
        echo json_encode(["status" => "success", "message" => "Vehicle added successfully"]);
    } catch (PDOException $e) {
        // Handle unique constraint or other SQL errors
        if ($e->getCode() == 23000) { // Unique constraint violation
            http_response_code(409); // Conflict
            echo json_encode([
                "status" => "error",
                "message" => "A vehicle with this plate number already exists"
            ]);
        } else {
            http_response_code(500); // Internal Server Error
            echo json_encode([
                "status" => "error",
                "message" => "Failed to add vehicle",
                "error" => $e->getMessage()
            ]);
        }
        exit();
    }
} else {
    // Handle invalid request method
    http_response_code(405); // Method Not Allowed
    header('Content-Type: application/json');
    echo json_encode(["status" => "error", "message" => "Invalid request method"]);
    exit();
}
?>