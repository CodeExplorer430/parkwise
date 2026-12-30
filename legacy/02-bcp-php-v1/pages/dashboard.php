<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: /index.php?error=Please log in first");
    exit;
}
?>

<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Type Management</title>
    <link rel="stylesheet" href="../assets/css/TM.css" />
  </head>
  <body>
    <header>
      <h1>DASHBOARD</h1>
      <a href="../includes/logout.php" class="logout-btn">
        <button>
            <img src="../assets/images/pngwing.com (2).png" alt="Logout Icon" width="20" height="20" />
            <b>LOGOUT</b>
        </button>
    </a>    
    </header>

    <main>
      <section class="options">
        <a href="TM1.html" class="option with-sticker">
          <b>WITH STICKER</b>
        </a>

        <a href="PM.html" class="option without-sticker">
          <b>WITHOUT STICKER</b>
        </a>
      </section>

      <section class="actions">
        <a href="../includes/DM-REF-OUT.php" class="action guess-out">
          <img src="../assets/images/pngwing.com (1).png" alt="Guess Out" width="70" height="70" />
          <b>GUESS OUT</b>
        </a>
        <a href="../includes/DM-VIP-OUT.php" class="action vip-out">
          <img src="../assets/images/pngwing.com (1).png" alt="VIP Out" width="70" height="70" />
          <b>VIP OUT</b>
        </a>
        <a href="../includes/DM-STICKER-OUT.php" class="action sticker-out">
          <img src="../assets/images/pngwing.com (1).png" alt="Sticker Out" width="70" height="70" />
          <b>STICKER OUT</b>
        </a>
      </section>
    </main>
  </body>
</html>

