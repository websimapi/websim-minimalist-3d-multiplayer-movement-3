import * as THREE from "three";

export function handleCollisions(scene, camera, newPosition, playerRadius, playerHeight) {
    let newX = newPosition.x;
    let newY = newPosition.y;
    let newZ = newPosition.z;
    let velocityY = newPosition.velocityY;
    let canJump = newPosition.canJump;
    let standingOnBlock = false;
    let isBoosted = false;


    // Get all blocks, barriers, trees, and rocks from the scene
    const collidableMeshes = scene.children.filter(child =>
        child.userData.isBlock || child.userData.isBarrier ||
        (child.type === "Group" && child.userData.isTree) || child.userData.isRock ||
        child.userData.isBouncePad || child.userData.isBoostPad || child.userData.isBerryBush
    );

    collidableMeshes.forEach(object => {
        let block = object;
        // Handle tree groups separately
        if (object.type === "Group" && object.userData.isTree) {
            // Only check collision with the trunk which has collision
            object.children.forEach(part => {
                if (part.userData.isBarrier) {
                    block = part;
                    checkCollision(block, object); // Pass the parent tree object to checkCollision
                }
            });
        } else {
            checkCollision(block);
        }
    });

    function checkCollision(block, tree = null) {
        const blockSize = new THREE.Vector3();
        if (block.geometry) {
            const boundingBox = new THREE.Box3().setFromObject(block);
            boundingBox.getSize(blockSize);
        } else {
            // Default size if geometry is not available
            blockSize.set(1, 1, 1);
        }

        const blockWidth = blockSize.x;
        const blockHeight = blockSize.y;
        const blockDepth = blockSize.z;
        let y = camera.position.y - 1.2;
        // Allow jump from a block: improved block standing detection
        if (
            velocityY <= 0 &&
            Math.abs(newX - block.position.x) < (blockWidth / 2 + playerRadius) &&
            Math.abs(newZ - block.position.z) < (blockDepth / 2 + playerRadius) &&
            Math.abs(y - (block.position.y + blockHeight / 2)) < 0.2 &&
            y >= block.position.y
        ) {
            standingOnBlock = true;
            newY = block.position.y + blockHeight / 2 + 0.01; // Place slightly above block
            velocityY = 0;
            canJump = true;

            if (block.userData.isBouncePad) {
                velocityY = 0.4; // Adjust for desired jump height
                newY = block.position.y + blockHeight / 2 + 0.1; // Place slightly above block
                canJump = false;
            } else if (block.userData.isBoostPad) {
                // Boost the player forward
                const cameraDirection = new THREE.Vector3();
                camera.getWorldDirection(cameraDirection);
                cameraDirection.normalize();

                const boostStrength = 5; // Adjust for desired boost strength
                newX += cameraDirection.x * boostStrength;
                newZ += cameraDirection.z * boostStrength;
                isBoosted = true;
            }
        }
        // Special Tree Handling: Allow standing on tree trunk
        else if (tree && tree.userData.isTree) {
            // Get trunk height from the bounding box of the trunk mesh
            let trunkHeight = blockHeight;
            if (
                velocityY <= 0 &&
                Math.abs(newX - block.position.x) < (blockWidth / 2 + playerRadius) &&
                Math.abs(newZ - block.position.z) < (blockDepth / 2 + playerRadius) &&
                y >= block.position.y + blockHeight / 2 - 0.5 && // Adjusted height check for tree
                y <= block.position.y + trunkHeight // Check if player is above the base of the trunk
            ) {
                standingOnBlock = true;
                newY = block.position.y + blockHeight + 0.01; // Position player on top of tree trunk
                velocityY = 0;
                canJump = true;
            }
        }
        // Horizontal collision detection with improved accuracy
        else if (
            Math.abs(newX - block.position.x) < (blockWidth / 2 + playerRadius) &&
            Math.abs(newZ - block.position.z) < (blockDepth / 2 + playerRadius) &&
            newY < block.position.y + blockHeight / 2 &&
            newY + playerHeight > block.position.y - blockHeight / 2
        ) {
            // Determine which side of the block was hit
            const xDist = Math.abs(camera.position.x - block.position.x);
            const zDist = Math.abs(camera.position.z - block.position.z);
            let movementX = newPosition.movementX;
            let movementZ = newPosition.movementZ;

            // Reset position based on which axis had greater movement
            if (xDist > zDist && Math.abs(movementX) > 0) {
                newX = camera.position.x;
            } else if (Math.abs(movementZ) > 0) {
                newZ = camera.position.z;
            }
        }
    }

    return {
        x: newX,
        y: newY,
        z: newZ,
        velocityY: velocityY,
        canJump: canJump,
        standingOnBlock: standingOnBlock,
        isBoosted: isBoosted
    };
}