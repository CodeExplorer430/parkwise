function validateLogin() {
    // Get the username and password values
    var username = document.getElementById('username').value;
    var password = document.getElementById('password').value;

    // Check if the username and password are correct
    if (username === "USER"||username ==="User"||username ==="user") {
        if (password === "PASS"||password ==="Pass"||password ==="pass") {
            // Redirect or exit the application (in web context, redirect to another page)
            window.location.assign ('../Type Management/TM.html'); // Change 'success.html' to your target page
        } else {
            // Show an error message if the password is incorrect
            alert("Incorrect password");
        }
    } else {
        // Show an error message if the username is incorrect
        alert("Incorrect username");
    }

}