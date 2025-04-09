import * as THREE from "three";

// Simple seeded random number generator
class MathRandom {
  constructor(seed) {
    this.seed = seed;
  }
  
  random() {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
}

export function createTerrain(scene, portals) {
    // Create barriers and walls
    function createBarriers() {
        // Use a deterministic random number generator based on a fixed seed
        const barrierSeed = 12345; // Fixed seed for deterministic generation
        let rng = new MathRandom(barrierSeed);
        
        // Wall material
        const wallMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x888888,
        roughness: 0.7,
        metalness: 0.2
        });
        
        // Create some random barriers
        for (let i = 0; i < 30; i++) {
        const width = 1 + rng.random() * 3;
        const height = 1 + rng.random() * 3;
        const depth = 1 + rng.random() * 3;
        
        const wallGeometry = new THREE.BoxGeometry(width, height, depth);
        const wall = new THREE.Mesh(wallGeometry, wallMaterial);
        
        // Random position, but not too close to center
        const angle = rng.random() * Math.PI * 2;
        const distance = 5 + rng.random() * 30;
        wall.position.x = Math.cos(angle) * distance;
        wall.position.z = Math.sin(angle) * distance;
        wall.position.y = height / 2;
        
        wall.castShadow = true;
        wall.receiveShadow = true;
        wall.userData.isBarrier = true;
        
        scene.add(wall);
        }
        
        // Add some platform blocks at various heights
        for (let i = 0; i < 20; i++) {
        const platformGeo = new THREE.BoxGeometry(2, 0.5, 2);
        const platform = new THREE.Mesh(platformGeo, wallMaterial);
        
        const angle = rng.random() * Math.PI * 2;
        const distance = 5 + rng.random() * 30;
        platform.position.x = Math.cos(angle) * distance;
        platform.position.z = Math.sin(angle) * distance;
        platform.position.y = 1 + rng.random() * 3;
        
        platform.castShadow = true;
        platform.receiveShadow = true;
        platform.userData.isBlock = true;
        
        scene.add(platform);
        }
    }
    
    createBarriers();
    
    // Create tall trees
    function createTrees() {
        // Use a deterministic random number generator for consistent tree placement
        const treeSeed = 54321; // Different seed than barriers
        let rng = new MathRandom(treeSeed);
        
        // Tree trunk materials (varying browns)
        const trunkMaterials = [
        new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ color: 0x6B4423, roughness: 0.9, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.8, metalness: 0.1 })
        ];
        
        // Tree leaves materials (varying greens)
        const leavesMaterials = [
        new THREE.MeshStandardMaterial({ color: 0x2E8B57, roughness: 0.8, metalness: 0.0 }),
        new THREE.MeshStandardMaterial({ color: 0x228B22, roughness: 0.8, metalness: 0.0 }),
        new THREE.MeshStandardMaterial({ color: 0x006400, roughness: 0.7, metalness: 0.0 })
        ];
        
        // Existing tree positions to prevent overlap
        const existingTreePositions = [];
        
        // Function to check if a position is too close to existing trees
        function isTooCloseToExistingTree(x, z, minDistance) {
        for (const pos of existingTreePositions) {
            const distance = Math.sqrt((x - pos.x) ** 2 + (z - pos.z) ** 2);
            if (distance < minDistance) {
            return true;
            }
        }
        return false;
        }
        
        // Create different types of trees
        for (let i = 0; i < 100; i++) {
        // Select random materials
        const trunkMaterial = trunkMaterials[Math.floor(rng.random() * trunkMaterials.length)];
        const leavesMaterial = leavesMaterials[Math.floor(rng.random() * leavesMaterials.length)];
        
        // Create tree group
        const tree = new THREE.Group();
        
        // Create tree trunk
        const trunkHeight = 5 + rng.random() * 7;
        const trunkRadius = 0.3 + rng.random() * 0.3;
        const trunkGeometry = new THREE.CylinderGeometry(trunkRadius * 0.8, trunkRadius * 1.2, trunkHeight, 8);
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = trunkHeight / 2;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        trunk.userData.isBarrier = true;
        tree.add(trunk);
        
        // Determine tree type (pine or broad-leaf)
        const isPine = rng.random() > 0.5;
        
        if (isPine) {
            // Pine tree (multiple cones stacked)
            const layers = 2 + Math.floor(rng.random() * 3);
            const baseRadius = trunkRadius * 6;
            const layerHeight = trunkHeight * 0.4;
            
            for (let j = 0; j < layers; j++) {
            const layerRadius = baseRadius * (1 - j * 0.2);
            const coneGeometry = new THREE.ConeGeometry(layerRadius, layerHeight, 8);
            const cone = new THREE.Mesh(coneGeometry, leavesMaterial);
            cone.position.y = trunkHeight * 0.5 + j * (layerHeight * 0.6);
            cone.castShadow = true;
            cone.receiveShadow = true;
            tree.add(cone);
            }
        } else {
            // Broad-leaf tree (ellipsoid or sphere)
            const leafShape = rng.random() > 0.5 ? 'ellipsoid' : 'sphere';
            const leavesRadius = trunkRadius * (4 + rng.random() * 2);
            
            if (leafShape === 'ellipsoid') {
            // Create ellipsoid using scaled sphere
            const leavesGeometry = new THREE.SphereGeometry(leavesRadius, 8, 8);
            const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
            leaves.position.y = trunkHeight * 0.7;
            leaves.scale.set(1, 1.2 + rng.random() * 0.5, 1);
            leaves.castShadow = true;
            leaves.receiveShadow = true;
            tree.add(leaves);
            } else {
            // Create multiple spheres for a more natural canopy
            const sphereCount = 2 + Math.floor(rng.random() * 3);
            for (let j = 0; j < sphereCount; j++) {
                const sphereSize = leavesRadius * (0.7 + rng.random() * 0.5);
                const leavesGeometry = new THREE.SphereGeometry(sphereSize, 8, 8);
                const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
                leaves.position.y = trunkHeight * 0.7;
                leaves.position.x = (rng.random() - 0.5) * trunkRadius * 2;
                leaves.position.z = (rng.random() - 0.5) * trunkRadius * 2;
                leaves.castShadow = true;
                leaves.receiveShadow = true;
                tree.add(leaves);
            }
            }
        }
        
        // Random position, avoiding center area and existing barriers
        let angle = rng.random() * Math.PI * 2;
        let distance = 10 + rng.random() * 30;
        let x = Math.cos(angle) * distance;
        let z = Math.sin(angle) * distance;
        
        // Try to find a position that's not too close to existing trees
        let attempts = 0;
        while (isTooCloseToExistingTree(x, z, 5) && attempts < 10) {
            angle = rng.random() * Math.PI * 2;
            distance = 10 + rng.random() * 30;
            x = Math.cos(angle) * distance;
            z = Math.sin(angle) * distance;
            attempts++;
        }
        
        // If a valid position was found, place the tree
        if (!isTooCloseToExistingTree(x, z, 5)) {
            tree.position.x = x;
            tree.position.z = z;
            
            // Add some random rotation and scale variation
            tree.rotation.y = rng.random() * Math.PI * 2;
            const treeScale = 0.8 + rng.random() * 0.5;
            tree.scale.set(treeScale, treeScale, treeScale);
            
            // Add custom property for collision detection
            tree.userData.isTree = true;
            
            scene.add(tree);
            
            // Store the tree position
            existingTreePositions.push({ x: x, z: z });
        }
        }
    }
    createTrees();
    
    // Create rocks
    function createRocks() {
        // Use a deterministic random number generator for consistent rock placement
        const rockSeed = 98765; // Different seed than trees and barriers
        let rng = new MathRandom(rockSeed);

        // Rock material (grey with some variation)
        const rockMaterial = new THREE.MeshStandardMaterial({
            color: 0x666666,
            roughness: 0.9,
            metalness: 0.05,
            flatShading: true // Give rocks a more rugged appearance
        });

        // Create rocks
        for (let i = 0; i < 50; i++) {
        // Rock geometry (Icosahedron for varied shape)
        const rockRadius = 0.5 + rng.random() * 1.5; // Vary rock sizes
        const rockDetail = Math.floor(rng.random() * 3); // Vary level of detail
        const rockGeometry = new THREE.IcosahedronGeometry(rockRadius, rockDetail);
        const rock = new THREE.Mesh(rockGeometry, rockMaterial);

        // Random position, avoiding center area and existing objects
        const angle = rng.random() * Math.PI * 2;
        const distance = 10 + rng.random() * 30;
        rock.position.x = Math.cos(angle) * distance;
        rock.position.z = Math.sin(angle) * distance;
        rock.position.y = 0; // Rocks sit on the ground

        // Add random rotation and scale variation
        rock.rotation.x = rng.random() * Math.PI * 2;
        rock.rotation.y = rng.random() * Math.PI * 2;
        rock.rotation.z = rng.random() * Math.PI * 2;
        const rockScale = 0.7 + rng.random() * 0.6; // Slightly squash/stretch rocks
        rock.scale.set(rockScale, rockScale * (0.6 + rng.random() * 0.4), rockScale);

        rock.castShadow = true;
        rock.receiveShadow = true;
        rock.userData.isRock = true; // Add custom property

        scene.add(rock);
        }
    }

    createRocks();

    function createBouncePads() {
        // Use a deterministic random number generator for consistent bounce pad placement
        const bouncePadSeed = 42690; // Different seed than other objects
        let rng = new MathRandom(bouncePadSeed);

        // Bounce pad material (bright color)
        const bouncePadMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFA500, // Orange
            roughness: 0.6,
            metalness: 0.3
        });

        // Boost pad material (bright color)
        const boostPadMaterial = new THREE.MeshStandardMaterial({
            color: 0x00FFFF, // Cyan
            roughness: 0.6,
            metalness: 0.3
        });

        // Create pads
        for (let i = 0; i < 15; i++) {
            // Pad geometry (Cylinder)
            const padRadius = 1;
            const padHeight = 0.4;
            const padGeometry = new THREE.CylinderGeometry(padRadius, padRadius, padHeight, 20);

            // Determine if it's a bounce pad or boost pad
            const isBoostPad = rng.random() > 0.5; // 50% chance of being a boost pad
            const padMaterial = isBoostPad ? boostPadMaterial : bouncePadMaterial;

            const pad = new THREE.Mesh(padGeometry, padMaterial);

            // Random position, avoiding center area and existing objects
            const angle = rng.random() * Math.PI * 2;
            const distance = 10 + rng.random() * 30;
            pad.position.x = Math.cos(angle) * distance;
            pad.position.z = Math.sin(angle) * distance;
            pad.position.y = 0.2; // Position slightly above the ground

            pad.castShadow = true;
            pad.receiveShadow = true;
            pad.userData.isBouncePad = !isBoostPad; // Custom property for bounce pads
            pad.userData.isBoostPad = isBoostPad; // Custom property for boost pads

            scene.add(pad);
        }
    }

    createBouncePads();

     // Portal creation
     function createPortals() {
        const portalMaterial = new THREE.MeshBasicMaterial({
            color: 0x800080, // Purple color
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.7
        });

        const portalGeometry = new THREE.CircleGeometry(2, 32);

        const portal1 = new THREE.Mesh(portalGeometry, portalMaterial);
        portal1.position.set(20, 1, 20);
        portal1.rotation.x = -Math.PI / 2; // Lay flat on the ground
        portal1.userData.isPortal = true;
        portal1.name = "portal1"; // Add a name for easy identification

        const portal2 = new THREE.Mesh(portalGeometry, portalMaterial);
        portal2.position.set(-20, 1, -20);
        portal2.rotation.x = -Math.PI / 2; // Lay flat on the ground
        portal2.userData.isPortal = true;
        portal2.name = "portal2"; // Add a name for easy identification
    
        scene.add(portal1);
        scene.add(portal2);

         // Store the portals in the portals object passed from app.js
         // portals.portal1 = portal1;  
         // portals.portal2 = portal2;  
    }

    createPortals();
}