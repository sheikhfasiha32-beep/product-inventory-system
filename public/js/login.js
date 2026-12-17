
$(document).ready(function () {

    $("#loginForm").on("submit", async function (event) {
        event.preventDefault();

        const email = $("#email").val().trim();
        const password = $("#password").val();
        const message = $("#loginMessage");
        const button = $("#loginBtn");

        if (!email || !password) {
            message
                .removeClass("d-none alert-success")
                .addClass("alert-danger")
                .text("Please enter email and password.");
            return;
        }

        button.prop("disabled", true).text("Logging in...");

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                message
                    .removeClass("d-none alert-danger")
                    .addClass("alert-success")
                    .text("Login successful! Redirecting...");

                window.location.href = "index.html";
            } else {
                message
                    .removeClass("d-none alert-success")
                    .addClass("alert-danger")
                    .text(result.message || "Invalid email or password.");
            }

        } catch (error) {
            message
                .removeClass("d-none alert-success")
                .addClass("alert-danger")
                .text("Unable to connect to server. Please try again.");
        } finally {
            button.prop("disabled", false).text("Login to Dashboard");
        }
    });

});
