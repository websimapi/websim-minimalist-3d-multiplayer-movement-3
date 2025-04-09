// speedboost.js

export function setupSpeedBoost(playerControls) {
    playerControls.originalSpeed = 0.2;
    playerControls.speedBoostActive = false;
    playerControls.speedBoostDuration = 5; // Speed boost duration in seconds
    playerControls.speedBoostMultiplier = 2; // Speed boost multiplier
    playerControls.speedBoostTimer = 0;

    playerControls.activateSpeedBoost = function() {
        this.speedBoostActive = true;
        this.speedBoostTimer = this.speedBoostDuration;
    };

    playerControls.updateSpeedBoost = function() {
        if (this.speedBoostActive) {
            this.speedBoostTimer -= 1 / 60; // Assuming 60 FPS
            if (this.speedBoostTimer <= 0) {
                this.speedBoostActive = false;
                this.speedBoostTimer = 0;
            }
        }
    };
}