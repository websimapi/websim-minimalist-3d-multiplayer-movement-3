// This file contains the dash-related logic for PlayerControls

export function setupDash(playerControls) {
  playerControls.dashSpeed = 1.5; // Multiplier for speed during dash
  playerControls.isDashing = false;
  playerControls.dashCooldown = 5; // Cooldown in seconds, reduced to 5 seconds
  playerControls.dashTimer = 0;
  playerControls.canDash = true;

  // Add dash attempt function to the PlayerControls class
  playerControls.attemptDash = function() {
    if (this.canDash) {
      this.isDashing = true;
      this.canDash = false;
      this.dashTimer = this.dashCooldown;

      // Apply the dash effect immediately
      setTimeout(() => {
        this.isDashing = false;
      }, 200); // Dash duration is 200ms

      console.log("Dashing!");
    } else {
      console.log("Dash on cooldown!");
    }
  };

  // Modify the update function to include dash cooldown logic
  playerControls.updateDash = function() {
    // Update dash cooldown timer
    if (this.dashTimer > 0) {
      this.dashTimer -= 1 / 60; // Assuming 60 FPS
    } else {
      this.canDash = true;
    }
  };
}