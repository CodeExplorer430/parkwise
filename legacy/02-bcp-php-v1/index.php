<?php
session_start();
if (isset($_SESSION['user_id'])) {
    header("Location: pages/dashboard.php");
    exit;
}
require_once 'includes/authenticate.php'; 
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>User Management</title>
    <link rel="stylesheet" href="assets/css/UM.css" />
</head>
<body>
<div class="form">
    <div class="">
        <div>
            <h1>PARKING</h1>
        </div>
        <div class="image">
            <img src="assets/images/bestlink_college_of_the_philippines_logo.png" width="220" height="200"/>
        </div>
        <div>
            <h2>SYSTEM</h2>
        </div>
    </div>
</div>
<div class="userform">
    <div class="loginform">
        <form method="POST" action="includes/authenticate.php">
            <h1 class="ATTENDANT">ATTENDANT</h1>
        
            <?php if (isset($_GET['error'])): ?>
                <div style="color: red; margin-bottom: 10px;"><?php echo htmlspecialchars($_GET['error']); ?></div>
            <?php endif; ?>
        
            <label for="username">USERNAME:</label>
            <input class="input1" type="text" name="username" id="username" required><br><br>
            <label>PASSWORD: </label>
            <input class="input2" type="password" name="password" id="password" required><br><br>
            <button type="submit">Login</button>
        </form>        
    </div>
</div>
</body>
</html>