import * as Phaser from "phaser";

// Geçici sahne: Phaser'ın sayfada doğru açılıp kapandığını gösterir. Oyun üçüncü oturumda gelecek.
class PlaceholderScene extends Phaser.Scene {
  create() {
    const ink = getComputedStyle(this.game.canvas).color;
    const label = this.add
      .text(0, 0, "Oyun hazırlanıyor", {
        fontFamily: "'Sofia Sans', sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: ink,
      })
      .setOrigin(0.5)
      .setResolution(window.devicePixelRatio);

    const center = () => label.setPosition(this.scale.width / 2, this.scale.height / 2);
    center();
    this.scale.on(Phaser.Scale.Events.RESIZE, center);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, center);
    });
  }
}

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.RESIZE },
    scene: PlaceholderScene,
  });
}
