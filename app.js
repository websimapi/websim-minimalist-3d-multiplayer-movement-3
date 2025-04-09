import * as THREE from "three";
import { PlayerControls } from "./controls.js";
import { createTerrain } from "./terrain.js"; // Import terrain creation
import { setupChat } from "./chat.js";

async function main() {
  // Generate a random player name
  let playerName = `Player${Math.floor(Math.random() * 1000)}`;
  
  // Setup Three.js scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB); // Light sky blue background

  // Initialize Websim room
  const room = new WebsimSocket();
  await room.initialize();

  let isTagger = false;
  
  // Initialize player score
  let playerScore = 0;

  // Function to update player score
  function updatePlayerScore() {
      if (!isTagger) {
          playerScore++;
          // Update score display
          scoreDisplay.innerText = `Score: ${playerScore}`;
      }
  }

  // Score display element
  const scoreDisplay = document.createElement('div');
  scoreDisplay.id = 'score-display';
  scoreDisplay.innerText = `Score: ${playerScore}`;
  document.body.appendChild(scoreDisplay);
  
  // Update score every second
  setInterval(updatePlayerScore, 1000);

  // Determine initial tagger.  Simplest solution is to always assign tagger to the first one in the list.
  // Set initial tagger based on roomState
  if (Object.keys(room.peers).length > 0 && !room.roomState.taggerId) {
    // If no tagger is assigned, assign it to the first player
    const firstClientId = Object.keys(room.peers)[0];
    room.updateRoomState({ taggerId: firstClientId });
  }
  
  // Check if the current player is the tagger
  if (room.roomState.taggerId === room.clientId) {
    isTagger = true;
  }

  // Function to check if no one is a tagger and assign someone
  function ensureTaggerExists() {
      if (!room.roomState.taggerId) {
          const playerIds = Object.keys(room.peers);
          if (playerIds.length > 0) {
              const newTaggerId = playerIds[Math.floor(Math.random() * playerIds.length)];
              room.updateRoomState({ taggerId: newTaggerId });
          }
      }
  }

  // Call ensureTaggerExists every 5 seconds to ensure someone is always a tagger
  setInterval(ensureTaggerExists, 5000);
  
  // Ensure a tagger exists immediately after initialization
  ensureTaggerExists();

  // Function to create a player mesh
  function createPlayerMesh(playerColor) {
    const playerGeometry = new THREE.CapsuleGeometry(0.4, 1.2, 4);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: playerColor });
    const playerMesh = new THREE.Mesh(playerGeometry, playerMaterial);
    playerMesh.castShadow = true;
    playerMesh.receiveShadow = true;
    return playerMesh;
  }

  // Store player meshes
  const playerMeshes = {};

  // Add the current player to the scene with the correct color
  const localPlayerMesh = createPlayerMesh(isTagger ? 'red' : 'blue');
  scene.add(localPlayerMesh);
  playerMeshes[room.clientId] = localPlayerMesh;

  // Add other players to the scene
  room.subscribePresence((presence) => {
    // Remove disconnected players
    Object.keys(playerMeshes).forEach(clientId => {
      if (!presence[clientId] && clientId !== room.clientId) {
        scene.remove(playerMeshes[clientId]);
        delete playerMeshes[clientId];
      }
    });

    // Add new players and update existing players
    Object.keys(presence).forEach(clientId => {
      if (clientId !== room.clientId) {
        if (!playerMeshes[clientId]) {
          const newPlayerMesh = createPlayerMesh(presence[clientId].isTagger ? 'red' : 'blue');
          scene.add(newPlayerMesh);
          playerMeshes[clientId] = newPlayerMesh;
        }
      }
    });
  });

  // Update player positions based on presence
  room.subscribePresence((presence) => {
    Object.keys(presence).forEach(clientId => {
      if (playerMeshes[clientId]) {
        const { x, y, z, isTagger } = presence[clientId];
        playerMeshes[clientId].position.set(x, y, z);
        playerMeshes[clientId].material.color.set(isTagger ? 'red' : 'blue');
      }
    });
  });

  // Handle tag requests
  room.subscribePresenceUpdateRequests((updateRequest, fromClientId) => {
    if (updateRequest.type === 'becomeTagger') {
      // Request that the previous tagger becomes a runner
      room.requestPresenceUpdate(fromClientId, { type: 'becomeRunner' });
    }
    if (updateRequest.type === 'becomeRunner') {
        // Make the current player the runner
        room.updatePresence({ isTagger: false });
    } else {
      // Handle other potential update requests
      console.warn('Unhandled presence update request:', updateRequest);
    }
  });

  // Subscribe to changes in the room state (taggerId)
  room.subscribeRoomState((roomState) => {
    const newTaggerId = roomState.taggerId;

    // Update isTagger status based on the new taggerId
    isTagger = newTaggerId === room.clientId;

    // Update local player's isTagger status
    room.updatePresence({ isTagger: isTagger });
    
    // Update player colors
     Object.keys(playerMeshes).forEach(clientId => {
        if (playerMeshes[clientId]) {
          playerMeshes[clientId].material.color.set(clientId === newTaggerId ? 'red' : 'blue');
        }
      });

    // Update tagger status message
    updateTaggerStatusMessage(isTagger);
  });
  
  function updateTaggerStatusMessage(isTagger) {
    if (isTagger) {
      // Display "You are the tagger" message
      if (!document.getElementById('tagger-message')) {
        const taggerMessage = document.createElement('div');
        taggerMessage.id = 'tagger-message';
        taggerMessage.innerText = 'You are the tagger!';
        document.body.appendChild(taggerMessage);
      }

      // Remove "You are a runner" message if it exists
      if (document.getElementById('runner-message')) {
        document.body.removeChild(document.getElementById('runner-message'));
      }
    } else {
      // Display "You are a runner" message
      if (!document.getElementById('runner-message')) {
        const runnerMessage = document.createElement('div');
        runnerMessage.id = 'runner-message';
        runnerMessage.innerText = 'You are a runner!';
        document.body.appendChild(runnerMessage);
      }

      // Remove "You are the tagger" message if it exists
      if (document.getElementById('tagger-message')) {
        document.body.removeChild(document.getElementById('tagger-message'));
      }
    }
  }
  
  // Safe initial position values
  const playerX = (Math.random() * 10) - 5;
  const playerZ = (Math.random() * 10) - 5;
  
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('game-container').appendChild(renderer.domElement);
  
  // Create portals object
  const portals = {};

  // Initialize player controls
  const playerControls = new PlayerControls(scene, room, {
    renderer: renderer,
    initialPosition: {
      x: playerX,
      y: 0.5,
      z: playerZ
    },
    portals: portals // Pass the portals object to player controls
  });
  const camera = playerControls.getCamera();

  // Initialize tagger status
  room.updatePresence({ isTagger: isTagger });
  
  // Display "You are the tagger" message if the player is red
  updateTaggerStatusMessage(isTagger);

  // Subscribe to changes in the isTagger property
  room.subscribePresence((presence) => {
    const currentPlayer = presence[room.clientId];
  
    if (currentPlayer) {
      const isTagger = currentPlayer.isTagger;
      
      // No need to update tagger messages here because roomState handles it now
    }
  });
  
  // Ambient light
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  
  // Directional light (sun)
  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(5, 10, 5);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 50;
  dirLight.shadow.camera.left = -25;
  dirLight.shadow.camera.right = 25;
  dirLight.shadow.camera.top = 25;
  dirLight.shadow.camera.bottom = -25;
  scene.add(dirLight);
  
  // Ground
  const groundGeometry = new THREE.PlaneGeometry(100, 100);
  const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x55aa55,
    roughness: 0.8,
    metalness: 0.2
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2; // Rotate to horizontal
  ground.receiveShadow = true;
  scene.add(ground);

  const gridHelper = new THREE.GridHelper(100, 100);
  scene.add(gridHelper);

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);
    playerControls.update();
    renderer.render(scene, camera);

    // Update and broadcast player position
    room.updatePresence({
      x: camera.position.x,
      y: camera.position.y - 1.2,
      z: camera.position.z,
    });
  }

  animate();

  // Tagging Logic
  document.addEventListener('click', () => {
    playerControls.attemptTag();
  });

  // Function to choose a random new tagger
  function chooseNewTagger() {
    const playerIds = Object.keys(room.peers);
    if (playerIds.length > 0) {
      const newTaggerId = playerIds[Math.floor(Math.random() * playerIds.length)];
      room.updateRoomState({ taggerId: newTaggerId });
    }
  }

  // Set timer to choose a new tagger every 3 minutes
  setInterval(chooseNewTagger, 3 * 60 * 1000);

  // Chat Functionality
  setupChat(room);

  // Create the terrain
  createTerrain(scene, portals);
}

main();

// Add gamemode message
const gamemodeMessage = document.createElement('div');
gamemodeMessage.id = 'gamemode-message';
gamemodeMessage.innerText = 'Gamemode: Classic';
document.body.appendChild(gamemodeMessage);