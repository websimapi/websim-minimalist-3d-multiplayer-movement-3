import * as THREE from 'three';
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export class MobileControlHandler {
    constructor(camera, domElement, options = {}) {
        this.camera = camera;
        this.domElement = domElement;
        this.moveForward = 0;
        this.moveRight = 0;
        this.jumpButtonPressed = false;
        
        this.initializeControls();
        this.setupEventListeners();
    }

    initializeControls() {
        // Initialize OrbitControls for camera rotation
        this.orbitControls = new OrbitControls(this.camera, this.domElement);
        this.orbitControls.enableDamping = true;
        this.orbitControls.dampingFactor = 0.05;
        this.orbitControls.enableZoom = false;
        this.orbitControls.enablePan = false;
        this.orbitControls.rotateSpeed = 1.5;
        this.orbitControls.minPolarAngle = 0;
        this.orbitControls.maxPolarAngle = Math.PI;

        // Set initial camera target
        const lookDirection = new THREE.Vector3(0, 0, -1);
        lookDirection.applyQuaternion(this.camera.quaternion);
        this.orbitControls.target.set(
            this.camera.position.x + lookDirection.x,
            this.camera.position.y,
            this.camera.position.z + lookDirection.z
        );
        this.orbitControls.update();

        // Initialize joystick
        this.initializeJoystick();
    }

    initializeJoystick() {
        // Ensure joystick container exists
        if (!document.getElementById('joystick-container')) {
            const container = document.createElement('div');
            container.id = 'joystick-container';
            document.body.appendChild(container);
        }

        // Initialize joystick
        this.joystick = nipplejs.create({
            zone: document.getElementById('joystick-container'),
            mode: 'static',
            position: { left: '50%', top: '50%' },
            color: 'rgba(255, 255, 255, 0.5)',
            size: 120
        });

        this.setupJoystickEvents();
    }

    setupJoystickEvents() {
        const SPEED = 0.2;

        this.joystick.on('move', (evt, data) => {
            const force = Math.min(data.force, 1);
            const angle = data.angle.radian - Math.PI / 2 + Math.PI;

            this.moveForward = -Math.cos(angle) * force * SPEED;
            this.moveRight = Math.sin(angle) * force * SPEED;
        });

        this.joystick.on('end', () => {
            this.moveForward = 0;
            this.moveRight = 0;
        });
    }

    setupEventListeners() {
        // Ensure jump button exists
        if (!document.getElementById('jump-button')) {
            const jumpButton = document.createElement('div');
            jumpButton.id = 'jump-button';
            jumpButton.innerText = 'JUMP';
            document.body.appendChild(jumpButton);
        }

        // Jump button events
        const jumpButton = document.getElementById('jump-button');
        jumpButton.addEventListener('touchstart', (event) => {
            this.jumpButtonPressed = true;
            event.preventDefault();
        });

        jumpButton.addEventListener('touchend', (event) => {
            this.jumpButtonPressed = false;
            event.preventDefault();
        });
    }

    update() {
        this.orbitControls.update();
    }

    getMovementValues() {
        return {
            moveForward: this.moveForward,
            moveRight: this.moveRight,
            jumpPressed: this.jumpButtonPressed
        };
    }
}