import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { handleCollisions } from "./collision.js";
import { setupDash } from "./dash.js";
import { setupSpeedBoost } from "./speedboost.js";
import { PortalHandler } from "./portal-handler.js"; // Import PortalHandler
import { MobileControlHandler } from "./mobile-controls.js";

// Movement constants
const SPEED = 0.2;
const GRAVITY = 0.01;
const JUMP_FORCE = 0.25;

// Refactor: Extracted movement logic to a separate module
class MovementHandler {
    constructor(controls) {
        this.controls = controls;
    }

    processMovement(camera, isMobile, moveForward, moveRight, keysPressed, velocity, GRAVITY, isClimbing, currentTree, climbSpeed, dashSpeed, isDashing, scene, canJump) {
        if (isMobile && document.pointerLockElement !== this.controls.domElement) return;

        // Get current position
        let x = camera.position.x;
        let y = camera.position.y - 1.2; // Adjust for eye height
        let z = camera.position.z;

        // Create movement vector based on key presses or joystick
        const moveDirection = new THREE.Vector3(0, 0, 0);

        if (isMobile) {
            // Use improved joystick movement logic
            if (moveForward !== 0 || moveRight !== 0) {
                // Calculate forward direction based on camera orientation
                const forward = new THREE.Vector3();
                camera.getWorldDirection(forward);
                forward.y = 0; // Keep movement on the xz plane
                forward.normalize();

                // Calculate right direction perpendicular to forward
                const right = new THREE.Vector3(-forward.z, 0, forward.x);

                // Apply movement in camera-relative directions
                moveDirection.addScaledVector(forward, moveForward);
                moveDirection.addScaledVector(right, moveRight);
            }
        } else {
            // Keyboard controls for desktop
            // Forward/backward movement
            if (keysPressed.has("w") || keysPressed.has("arrowup")) {
                moveDirection.z = 1;
            } else if (keysPressed.has("s") || keysPressed.has("arrowdown")) {
                moveDirection.z = -1;
            }

            // Left/right movement
            if (keysPressed.has("a") || keysPressed.has("arrowleft")) {
                moveDirection.x = 1;
            } else if (keysPressed.has("d") || keysPressed.has("arrowright")) {
                moveDirection.x = -1;
            }
        }

        if (!isMobile && moveDirection.length() > 0) {
            moveDirection.normalize();
        }

        // Calculate camera-based movement vectors
        const cameraDirection = new THREE.Vector3();
        camera.getWorldDirection(cameraDirection);
        cameraDirection.y = 0;
        cameraDirection.normalize();

        const rightVector = new THREE.Vector3();
        rightVector.crossVectors(camera.up, cameraDirection).normalize();

        const movement = new THREE.Vector3();
        if (!isMobile) {
            // Desktop movement
            if (moveDirection.z !== 0) {
                movement.add(cameraDirection.clone().multiplyScalar(moveDirection.z));
            }
            if (moveDirection.x !== 0) {
                movement.add(rightVector.clone().multiplyScalar(moveDirection.x));
            }

            if (movement.length() > 0) {
                movement.normalize().multiplyScalar(SPEED);
            }
        } else {
            // Mobile movement: use the joystick values directly (which already incorporate SPEED)
            movement.copy(moveDirection);
        }

        // Apply gravity and vertical velocity
        velocity.y -= GRAVITY;

        // Climbing Movement
        if (isClimbing && currentTree) {
            velocity.y = 0; // Disable gravity while climbing
            if (keysPressed.has("w") || keysPressed.has("arrowup")) {
                velocity.y = climbSpeed; // Climb up
            } else if (keysPressed.has("s") || keysPressed.has("arrowdown")) {
                velocity.y = -climbSpeed; // Climb down
            }
        }

        let newX = isMobile ? camera.position.x + movement.x : camera.position.x + movement.x;
        let newY = y + velocity.y;
        let newZ = isMobile ? camera.position.z + movement.z : camera.position.z + movement.z;

        // Apply dash if active
        if (isDashing) {
            newX += movement.x * dashSpeed;
            newZ += movement.z * dashSpeed;
        }

        const playerRadius = 0.3;
        const playerHeight = 1.8;

        // Collision Detection (Moved to collision.js)
        const collisionResult = handleCollisions(
            scene,
            camera,
            {
                x: newX,
                y: newY,
                z: newZ,
                velocityY: velocity.y,
                canJump: canJump,
                movementX: movement.x,
                movementZ: movement.z,
                isBoosted: false
            },
            playerRadius,
            playerHeight
        );

        newX = collisionResult.x;
        newY = collisionResult.y;
        newZ = collisionResult.z;
        velocity.y = collisionResult.velocityY;
        canJump = collisionResult.canJump;

        // Ground check: keep the player on the ground unless jumping.
        if (newY <= 0.5 && !collisionResult.standingOnBlock) {
            newY = 0.5;
            velocity.y = 0;
            canJump = true;
        }

        // Update camera position; add eye offset of 1.2 above player center
        camera.position.set(newX, newY + 1.2, newZ);

        if (isMobile && this.controls.orbitControls) {
            // Calculate full camera direction without constraining to the xz plane
            const cameraDirection = new THREE.Vector3();
            camera.getWorldDirection(cameraDirection);

            if (isNaN(cameraDirection.x) || isNaN(cameraDirection.y) || isNaN(cameraDirection.z)) {
                console.log('Invalid camera direction detected, resetting');
                cameraDirection.set(0, 0, -1);
            }

            cameraDirection.normalize();

            this.controls.orbitControls.target.set(
                newX + cameraDirection.x,
                newY + 1.2 + cameraDirection.y,
                newZ + cameraDirection.z
            );
        }

        if (isMobile && this.controls.orbitControls) {
            this.controls.orbitControls.update();
        }

        return {
            newX,
            newY,
            newZ,
            velocity,
            canJump
        };
    }
}

export class PlayerControls {
    constructor(scene, room, options = {}) {
        this.scene = scene;
        this.room = room;
        this.camera = options.camera || new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = options.renderer;
        this.domElement = this.renderer ? this.renderer.domElement : document.body;

        // Player state
        this.velocity = new THREE.Vector3();
        this.canJump = true;
        this.keysPressed = new Set();
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent.userAgent);

        // Mobile controls handler
        this.mobileControls = null;
        if (this.isMobile) {
            this.mobileControls = new MobileControlHandler(this.camera, this.domElement);
        }

        // Initial player position
        const initialPos = options.initialPosition || {};
        this.playerX = initialPos.x || (Math.random() * 10) - 5;
        this.playerY = initialPos.y || 0.5;
        this.playerZ = initialPos.z || (Math.random() * 10) - 5;

        // Set initial camera position
        this.camera.position.set(this.playerX, this.playerY + 1.2, this.playerZ);

        // Initialize controls based on device
        this.initializeControls();

        // Setup event listeners
        this.setupEventListeners();

        // Player Color
        this.playerColor = options.playerColor || 'red';

        this.tagRadius = 3; // Radius within which a player can be tagged

        // Climbing variables
        this.isClimbing = false;
        this.climbSpeed = 0.1; // Adjust as needed
        this.currentTree = null; // The tree the player is currently climbing

        // Setup Dash Functionality
        this.dashSpeed = 1.5;
        setupDash(this);

        // Speed boost variables
        this.originalSpeed = SPEED;
        this.speedBoostActive = false;
        this.speedBoostDuration = 5; // Speed boost duration in seconds
        this.speedBoostMultiplier = 2; // Speed boost multiplier
        this.speedBoostTimer = 0;

        // Setup Speed Boost Functionality
        setupSpeedBoost(this);

        // Store portals for the controls
        this.portals = options.portals || {};

        // Initialize movement handler
        this.movementHandler = new MovementHandler(this);

        // Initialize portal handler
        this.portalHandler = new PortalHandler();
    }

    initializeControls() {
        if (this.isMobile) {
            // Mobile controls are handled in mobile-controls.js
        } else {
            this.initializeDesktopControls();
        }
    }

    initializeDesktopControls() {
        this.controls = new PointerLockControls(this.camera, this.domElement);

        // Increase sensitivity for Safari
        const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
        if (isSafari) {
            this.controls.pointerSpeed = 2.0; // Double sensitivity for Safari
        }

        // Add instructions for desktop
        const instructionsDiv = document.createElement("div");
        instructionsDiv.className = "instructions";
        instructionsDiv.innerHTML = "Click to lock controls. <br>Use WASD to move, Space to jump.";
        document.getElementById('game-container').appendChild(instructionsDiv);

        // Lock controls on click
        document.addEventListener('click', () => {
            if (!this.controls.isLocked) {
                try {
                    this.controls.lock();
                } catch (error) {
                    console.error("Failed to lock pointer:", error);
                }
            }
        });

        // Listen for pointer lock changes
        this.controls.addEventListener('lock', () => {
            if (document.querySelector(".instructions")) {
                document.querySelector(".instructions").style.display = 'none';
            }
        });

        this.controls.addEventListener('unlock', () => {
            if (document.querySelector(".instructions")) {
                document.querySelector(".instructions").style.display = 'block';
            }
        });
    }

    setupEventListeners() {
        // Listen for key events (for desktop controls)
        document.addEventListener("keydown", (e) => {
            this.keysPressed.add(e.key.toLowerCase());

            // Handle jump with spacebar
            if (e.key === " " && this.canJump) {
                this.velocity.y = JUMP_FORCE;
                this.canJump = false;
            }

            // Handle tagging with "t" key
            if (e.key === "t") {
                this.attemptTag();
            }

            // Handle climbing with "c" key
            if (e.key === "c") {
                this.toggleClimbing();
            }

            // Handle dash with "q" key
            if (e.key === "q") {
                this.attemptDash();
            }
        });

        document.addEventListener("keyup", (e) => {
            this.keysPressed.delete(e.key.toLowerCase());
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            if (this.renderer) {
                this.renderer.setSize(window.innerWidth, window.innerHeight);
            }
        });
    }

    toggleClimbing() {
        if (this.isClimbing) {
            this.stopClimbing();
        } else {
            this.startClimbing();
        }
    }

    startClimbing() {
        // Check if the player is near a tree
        const nearbyTree = this.getNearestTree();
        if (nearbyTree) {
            this.isClimbing = true;
            this.canJump = false; // Prevent jumping while climbing
            this.velocity.y = 0; // Reset vertical velocity
            this.currentTree = nearbyTree;

            // Optionally, lock the player's horizontal movement to the tree's position
            // this.camera.position.x = nearbyTree.position.x;
            // this.camera.position.z = nearbyTree.position.z;
        }
    }

    stopClimbing() {
        this.isClimbing = false;
        this.canJump = true;
        this.currentTree = null;
    }

    getNearestTree() {
        let nearestTree = null;
        let minDistance = Infinity;

        this.scene.children.forEach(child => {
            if (child.type === "Group" && child.userData.isTree) {
                const distance = this.camera.position.distanceTo(child.position);
                if (distance < minDistance && distance < 3) { // Adjust the maximum distance as needed
                    minDistance = distance;
                    nearestTree = child;
                }
            }
        });

        return nearestTree;
    }

    attemptTag() {
        const currentPlayerPosition = this.camera.position;
        const currentPlayerId = this.room.clientId;
        const currentPlayer = this.room.presence[currentPlayerId];

        if (currentPlayer && currentPlayer.isTagger) {
            for (const otherPlayerId in this.room.presence) {
                if (otherPlayerId !== currentPlayerId) {
                    const otherPlayer = this.room.presence[otherPlayerId];
                    if (otherPlayer && otherPlayer.x !== undefined && otherPlayer.y !== undefined && otherPlayer.z !== undefined && !otherPlayer.isTagger) {
                        const distance = currentPlayerPosition.distanceTo(new THREE.Vector3(otherPlayer.x, otherPlayer.y, otherPlayer.z));
                        if (distance <= this.tagRadius) {
                            // Update roomState to make the other player the tagger
                            this.room.updateRoomState({ taggerId: otherPlayerId });
                            break; // Only tag one player at a time
                        }
                    }
                }
            }
        }
    }

    processMovement() {
        const result = this.movementHandler.processMovement(
            this.camera,
            this.isMobile,
            this.moveForward,
            this.moveRight,
            this.keysPressed,
            this.velocity,
            GRAVITY,
            this.isClimbing,
            this.currentTree,
            this.climbSpeed,
            this.dashSpeed,
            this.isDashing,
            this.scene,
            this.canJump
        );

        this.velocity = result.velocity;
        this.canJump = result.canJump;
    }

    attemptDash() {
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
    }

    update() {
        if (this.isMobile && this.mobileControls) {
            const mobileMovement = this.mobileControls.getMovementValues();
            this.moveForward = mobileMovement.moveForward;
            this.moveRight = mobileMovement.moveRight;

            if (mobileMovement.jumpPressed && this.canJump) {
                this.velocity.y = JUMP_FORCE;
                this.canJump = false;
            }

            this.mobileControls.update();
        }

        this.processMovement();

        // Update dash cooldown timer
        if (this.dashTimer > 0) {
            this.dashTimer -= 1 / 60; // Assuming 60 FPS
        } else {
            this.canDash = true;
        }

        // Update speed boost status
        if (this.speedBoostActive) {
            this.updateSpeedBoost();
        }

        // Handle portal collisions // Call the portalHandler's handlePortalCollisions
        this.portalHandler.handlePortalCollisions(this.camera, this.portals);
        this.portalHandler.updateCooldown();
    }

    getCamera() {
        return this.camera;
    }

    getPlayerColor() {
        return this.playerColor;
    }
}