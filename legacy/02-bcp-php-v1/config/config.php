<?php
// Application-wide configurations
define('DB_HOST', 'localhost');
define('DB_NAME', 'parking_system');
define('DB_USER', 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('BASE_URL', 'http://localhost/bcp-parking-system/');

// Error reporting
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Optional debugging
define('DEBUG_MODE', true);
?>
