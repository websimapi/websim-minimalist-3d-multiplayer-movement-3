import * as THREE from "three";

export class PortalHandler {
  constructor() {
    this.portalCooldown = 5; // Cooldown in seconds
    this.portalTimer = 0;
    this.canTeleport = true;
    this.currentPortal = null;
  }

  handlePortalCollisions(camera, portals) {
    if (!this.canTeleport || !portals || !portals.portal1 || !portals.portal2) return;

    const distanceToPortal1 = camera.position.distanceTo(portals.portal1.position);
    const distanceToPortal2 = camera.position.distanceTo(portals.portal2.position);

    if (distanceToPortal1 < 2.5 && this.currentPortal !== 'portal1') {
      camera.position.set(
        portals.portal2.position.x,
        portals.portal2.position.y + 1.2,
        portals.portal2.position.z
      );
      this.startCooldown('portal1');
    } else if (distanceToPortal2 < 2.5 && this.currentPortal !== 'portal2') {
      camera.position.set(
        portals.portal1.position.x,
        portals.portal1.position.y + 1.2,
        portals.portal1.position.z
      );
      this.startCooldown('portal2');
    }
  }

  startCooldown(portalName) {
    this.canTeleport = false;
    this.portalTimer = this.portalCooldown;
    this.currentPortal = portalName;
  }

  updateCooldown() {
    if (!this.canTeleport) {
      this.portalTimer -= 1 / 60; // Assuming 60 FPS
      if (this.portalTimer <= 0) {
        this.canTeleport = true;
        this.portalTimer = 0;
        this.currentPortal = null;
      }
    }
  }
}