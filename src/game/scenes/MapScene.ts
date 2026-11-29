import Phaser from 'phaser';
import type { GameSimulation } from '@core/simulation';
import type { HouseholdData, YardBreedingSlot } from '@schemas/household';
import type { FacingDirection } from '@schemas/save';
import { getTiledProp, type TiledMapData, type TiledObjectData } from '@schemas/tiled';
import { getContentRegistry } from '../content-registry';
import { LightingWeatherPipeline } from '../render/LightingWeatherPipeline';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './BootScene';

export interface ActiveInteractable {
  id: string;
  kind: 'portal' | 'interactable' | 'npc' | 'breeding_spot' | 'dog';
  labelPtBr: string;
  worldX: number;
  worldY: number;
  targetMap?: string;
  targetSpawn?: string;
  actionId?: string;
  npcId?: string;
  householdId?: string;
  slotId?: string;
}

export interface MapSceneCallbacks {
  onToast: (messagePtBr: string) => void;
  onOpenDialogue: (
    npcId: string,
    name: string,
    title: string,
    portraitKey: string,
    text: string,
    trust: number,
  ) => void;
  onOpenSocialEncounter: (npcId: string) => void;
  onOpenYardAction: (household: HouseholdData, slot: YardBreedingSlot) => void;
  onOpenChartAudit: (householdId: string) => void;
  onOpenRoutePlanner: () => void;
  onOpenStudyShop: () => void;
  onStartPlazaRhythm: () => void;
  onOpenBackpack: () => void;
  onOpenTablet: () => void;
  onSleepRequested: () => void;
  onSaveRequested: () => void;
  onPlaySfx: (kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water') => void;
  onZoneLoaded: (zoneId: string, displayName: string, yardHousehold: HouseholdData | null) => void;
  onPromptChanged: (labelPtBr: string | null) => void;
}

interface SpawnedNpc {
  npcId: string;
  name: string;
  spriteKey: string;
  facing: FacingDirection;
  sprite: Phaser.Physics.Arcade.Sprite;
}

export class MapScene extends Phaser.Scene {
  private sim!: GameSimulation;
  private callbacks!: MapSceneCallbacks;

  private tilemap: Phaser.Tilemaps.Tilemap | null = null;
  private collisionLayer: Phaser.Tilemaps.TilemapLayer | null = null;
  private mapLayers: Phaser.Tilemaps.TilemapLayer[] = [];
  private scenery: Phaser.GameObjects.Image[] = [];
  private currentMapData!: TiledMapData;
  private currentZoneId = '';
  private currentYardHousehold: HouseholdData | null = null;
  private isOutdoors = false;
  private staminaSlopeFactor = 1;

  private player!: Phaser.Physics.Arcade.Sprite;
  private playerFacing: FacingDirection = 'down';
  private npcGroup!: Phaser.Physics.Arcade.StaticGroup;
  private spawnedNpcs: SpawnedNpc[] = [];
  private colliders: Phaser.Physics.Arcade.Collider[] = [];

  private brutusSprite: Phaser.GameObjects.Sprite | null = null;
  private brutusZoneRect: Phaser.Geom.Rectangle | null = null;
  private brutusRingGraphics!: Phaser.GameObjects.Graphics;
  private brutusScareCooldownMs = 0;

  private entityShadowGraphics!: Phaser.GameObjects.Graphics;
  private dustGraphics!: Phaser.GameObjects.Graphics;
  private dustPuffs: { x: number; y: number; life: number; maxLife: number }[] = [];
  private dustSpawnCooldownMs = 0;
  private yardMarkersGraphics!: Phaser.GameObjects.Graphics;
  private pulseClock = 0;

  private lighting!: LightingWeatherPipeline;
  private lastPromptLabel: string | null = null;

  private inspectorGraphics!: Phaser.GameObjects.Graphics;
  private inspectorText!: Phaser.GameObjects.Text;
  private inspectorVisible = false;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyM!: Phaser.Input.Keyboard.Key;
  private keyTab!: Phaser.Input.Keyboard.Key;
  private keyF3!: Phaser.Input.Keyboard.Key;
  private keyF5!: Phaser.Input.Keyboard.Key;

  private nearestInteractable: ActiveInteractable | null = null;
  private isTransitioning = false;
  private ready = false;

  constructor() {
    super({ key: 'MapScene' });
  }

  public initServices(sim: GameSimulation, callbacks: MapSceneCallbacks): void {
    this.sim = sim;
    this.callbacks = callbacks;
  }

  public isReady(): boolean {
    return this.ready;
  }

  public create(): void {
    if (!this.sim) {
      throw new Error('MapScene iniciada antes de initServices()');
    }

    this.cameras.main.setBackgroundColor('#1b1624');
    this.cameras.main.setRoundPixels(true);

    this.lighting = new LightingWeatherPipeline(this);
    this.npcGroup = this.physics.add.staticGroup();
    this.brutusRingGraphics = this.add.graphics().setDepth(32);
    this.entityShadowGraphics = this.add.graphics().setDepth(34);
    this.dustGraphics = this.add.graphics().setDepth(36);
    this.yardMarkersGraphics = this.add.graphics().setDepth(950);

    this.inspectorGraphics = this.add.graphics().setDepth(1700).setVisible(false);
    this.inspectorText = this.add
      .text(6, VIRTUAL_HEIGHT - 20, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#ffd15c',
        backgroundColor: '#1b1624cc',
        padding: { x: 4, y: 2 },
      })
      .setScrollFactor(0)
      .setDepth(1710)
      .setResolution(2)
      .setVisible(false);

    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
      this.keyM = kb.addKey(Phaser.Input.Keyboard.KeyCodes.M);
      this.keyTab = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
      this.keyF3 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.F3);
      this.keyF5 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.F5);

      this.keyE.on('down', () => this.triggerNearestInteraction());
      this.keySpace.on('down', () => this.triggerNearestInteraction());
      this.keyM.on('down', () => this.callbacks.onOpenBackpack());
      this.keyTab.on('down', (e: KeyboardEvent) => {
        e.preventDefault();
        this.callbacks.onOpenTablet();
      });
      this.keyF3.on('down', () => this.toggleInspector());
      this.keyF5.on('down', () => this.callbacks.onSaveRequested());
    }

    const initial = this.sim.getState();
    this.player = this.physics.add
      .sprite(initial.player.tileX * 16 + 8, initial.player.tileY * 16 + 8, 'char-alex', 0)
      .setOrigin(0.5, 0.85);
    this.player.setCollideWorldBounds(true);
    this.player.body?.setSize(10, 8);
    this.player.body?.setOffset(3, 22);
    this.playerFacing = initial.player.facing;

    this.loadZone(initial.player.zoneId, initial.player.tileX, initial.player.tileY, initial.player.facing);
    this.ready = true;
  }

  public loadZone(zoneId: string, tileX: number, tileY: number, facing?: FacingDirection): void {
    const registry = getContentRegistry();
    const mapData = registry.maps[zoneId];
    if (!mapData) {
      throw new Error(`Mapa inexistente no registry: ${zoneId}`);
    }
    this.currentZoneId = zoneId;
    this.currentMapData = mapData;
    this.currentYardHousehold = this.sim.getHouseholdForYard(zoneId);
    this.isOutdoors = Boolean(getTiledProp(mapData.properties, 'isOutdoors') ?? false);
    this.staminaSlopeFactor = Number(getTiledProp(mapData.properties, 'staminaSlopeFactor') ?? 1);
    const displayName = String(getTiledProp(mapData.properties, 'displayName') ?? zoneId);

    for (const c of this.colliders) c.destroy();
    this.colliders = [];
    for (const layer of this.mapLayers) layer.destroy();
    this.mapLayers = [];
    for (const image of this.scenery) image.destroy();
    this.scenery = [];
    this.tilemap?.destroy();
    this.tilemap = null;
    this.collisionLayer = null;
    this.brutusSprite?.destroy();
    this.brutusSprite = null;
    this.brutusZoneRect = null;
    this.brutusRingGraphics.clear();
    this.entityShadowGraphics.clear();
    this.dustGraphics.clear();
    this.dustPuffs = [];
    this.yardMarkersGraphics.clear();

    const cacheKey = `tiled-${zoneId}`;
    if (this.cache.tilemap.exists(cacheKey)) {
      this.cache.tilemap.remove(cacheKey);
    }
    this.cache.tilemap.add(cacheKey, {
      format: Phaser.Tilemaps.Formats.TILED_JSON,
      data: structuredClone(mapData),
    });

    const tilemap = this.make.tilemap({ key: cacheKey });
    const tilesets = mapData.tilesets.map(({ name }) => {
      const tileset = tilemap.addTilesetImage(name, name);
      if (!tileset) throw new Error(`Tileset ausente: ${name}`);
      return tileset;
    });
    this.tilemap = tilemap;

    const depths: Record<string, number> = {
      ground_base: 0,
      ground_detail: 10,
      props_low: 25,
      entities_y_sort: 40,
      overhead: 1000,
    };

    for (const name of ['ground_base', 'ground_detail', 'collisions', 'props_low', 'entities_y_sort', 'overhead']) {
      const layer = tilemap.createLayer(name, tilesets, 0, 0);
      if (!layer) continue;
      if (name === 'collisions') {
        layer.setVisible(false);
        layer.setCollisionByExclusion([-1, 0]);
        this.collisionLayer = layer;
      } else {
        layer.setDepth(depths[name] ?? 0);
      }
      this.mapLayers.push(layer);
    }

    const worldW = mapData.width * 16;
    const worldH = mapData.height * 16;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    const spawnWorldX = tileX * 16 + 8;
    const spawnWorldY = tileY * 16 + 12;
    this.player.setPosition(spawnWorldX, spawnWorldY);
    this.player.setVelocity(0, 0);
    if (facing) this.playerFacing = facing;
    this.player.anims.play(`char-alex-idle-${this.playerFacing}`, true);
    this.sim.setPlayerPosition(tileX, tileY, this.playerFacing);

    const cam = this.cameras.main;
    if (worldW <= VIRTUAL_WIDTH && worldH <= VIRTUAL_HEIGHT) {
      cam.stopFollow();
      cam.removeBounds();
      cam.centerOn(worldW / 2, worldH / 2);
    } else {
      cam.setBounds(0, 0, worldW, worldH);
      cam.startFollow(this.player, true, 0.14, 0.14);
    }

    if (this.collisionLayer) {
      this.colliders.push(this.physics.add.collider(this.player, this.collisionLayer));
    }

    const objects = this.getMapObjects();
    for (const obj of objects.filter(object => object.type === 'prop_ysort')) {
      const frame = getTiledProp(obj.properties, 'frame');
      if (typeof frame !== 'string') continue;
      this.scenery.push(this.add.image(obj.x, obj.y, 'scenery', frame)
        .setOrigin(0, 0).setDepth(100 + obj.y + obj.height));
    }
    this.lighting.configureForMap(this.isOutdoors, objects);

    // Spawna Brutus se houver dog_zone no mapa
    const dogObj = objects.find((o) => o.type === 'dog_zone');
    if (dogObj) {
      this.brutusZoneRect = new Phaser.Geom.Rectangle(dogObj.x, dogObj.y, dogObj.width, dogObj.height);
      this.brutusSprite = this.add
        .sprite(dogObj.x + dogObj.width / 2, dogObj.y + 12, 'pet-brutus', 0)
        .setOrigin(0.5, 0.85)
        .setDepth(100 + dogObj.y + 12);
      this.brutusSprite.anims.play('pet-brutus-wag', true);
    }

    this.refreshNpcsInZone();
    this.applyDynamicHortaTiles();
    this.colliders.push(this.physics.add.collider(this.player, this.npcGroup));

    this.drawInspectorGeometry();
    this.callbacks.onZoneLoaded(zoneId, displayName, this.currentYardHousehold);
  }

  public applyDynamicHortaTiles(): void {
    if (this.currentZoneId !== 'vila-do-corrego' || !this.tilemap) return;
    const groundLayer = this.mapLayers.find((l) => l.layer.name === 'ground_base');
    if (!groundLayer) return;

    const stage = this.sim.getState().campaign.hortaStage;
    const gidByStage = [130, 131, 132, 133] as const;
    const targetGid = gidByStage[Math.max(0, Math.min(3, stage))] ?? 130;

    for (let ty = 3; ty <= 7; ty += 1) {
      for (let tx = 13; tx <= 24; tx += 1) {
        groundLayer.putTileAt(targetGid, tx, ty);
      }
    }
  }

  public refreshNpcsInZone(): void {
    for (const s of this.spawnedNpcs) s.sprite.destroy();
    this.spawnedNpcs = [];
    this.npcGroup.clear(true, true);

    const registry = getContentRegistry();
    const objects = this.getMapObjects();
    const placements = this.sim.getCurrentZoneNpcPlacements();

    for (const placement of placements) {
      const npcData = registry.npcsById[placement.npcId];
      if (!npcData) continue;
      const anchor = objects.find(
        (o) => o.type === 'npc_anchor' && getTiledProp(o.properties, 'anchorId') === placement.anchor,
      );
      if (!anchor) continue;

      const x = anchor.x + 8;
      const y = anchor.y + 12;
      const sprite = this.npcGroup.create(x, y, npcData.appearance.spriteKey, 0) as Phaser.Physics.Arcade.Sprite;
      sprite.setOrigin(0.5, 0.85);
      sprite.setDepth(100 + sprite.y);
      sprite.anims.play(`${npcData.appearance.spriteKey}-idle-${placement.facing}`, true);
      sprite.refreshBody();
      sprite.body?.setSize(12, 10);
      sprite.body?.setOffset(2, 20);

      this.spawnedNpcs.push({
        npcId: npcData.id,
        name: npcData.name,
        spriteKey: npcData.appearance.spriteKey,
        facing: placement.facing,
        sprite,
      });
    }
  }

  public toggleInspector(force?: boolean): boolean {
    this.inspectorVisible = force ?? !this.inspectorVisible;
    this.inspectorGraphics.setVisible(this.inspectorVisible);
    this.inspectorText.setVisible(this.inspectorVisible);
    if (this.inspectorVisible) this.drawInspectorGeometry();
    return this.inspectorVisible;
  }

  public getInteractables(): ActiveInteractable[] {
    const items: ActiveInteractable[] = [];
    const state = this.sim.getState();

    for (const obj of this.getMapObjects()) {
      if (obj.type === 'portal') {
        items.push({
          id: `portal-${obj.id}`,
          kind: 'portal',
          labelPtBr: String(getTiledProp(obj.properties, 'labelPtBr') ?? 'Entrar'),
          worldX: obj.x + obj.width / 2,
          worldY: obj.y + obj.height / 2,
          targetMap: String(getTiledProp(obj.properties, 'targetMap') ?? ''),
          targetSpawn: String(getTiledProp(obj.properties, 'targetSpawn') ?? ''),
        });
      } else if (obj.type === 'interactable') {
        items.push({
          id: `inter-${obj.id}`,
          kind: 'interactable',
          labelPtBr: String(getTiledProp(obj.properties, 'labelPtBr') ?? 'Interagir'),
          worldX: obj.x + obj.width / 2,
          worldY: obj.y + obj.height / 2,
          actionId: String(getTiledProp(obj.properties, 'actionId') ?? ''),
        });
      } else if (obj.type === 'breeding_spot' && this.currentYardHousehold) {
        const slotId = String(getTiledProp(obj.properties, 'slotId') ?? '');
        const slot = this.currentYardHousehold.yardBreedingSlots.find((s) => s.slotId === slotId);
        const houseRuntime = state.households[this.currentYardHousehold.id];
        if (slot && !houseRuntime?.resolvedSlotIds.includes(slotId)) {
          items.push({
            id: `spot-${slotId}`,
            kind: 'breeding_spot',
            labelPtBr: `Vistoriar: ${slot.labelPtBr}`,
            worldX: obj.x + obj.width / 2,
            worldY: obj.y + obj.height / 2,
            householdId: this.currentYardHousehold.id,
            slotId,
          });
        }
      } else if (obj.type === 'dog_zone' && this.brutusSprite) {
        items.push({
          id: 'dog-brutus',
          kind: 'dog',
          labelPtBr: state.daily.brutusBefriendedToday
            ? 'Fazer carinho no Brutus'
            : 'Dar petisco para o Brutus',
          worldX: this.brutusSprite.x,
          worldY: this.brutusSprite.y,
        });
      }
    }

    for (const npc of this.spawnedNpcs) {
      items.push({
        id: npc.npcId,
        kind: 'npc',
        labelPtBr: `Conversar com ${npc.name}`,
        worldX: npc.sprite.x,
        worldY: npc.sprite.y - 6,
        npcId: npc.npcId,
      });
    }
    return items;
  }

  public triggerNearestInteraction(): boolean {
    if (this.isTransitioning || this.sim.isPaused() || !this.nearestInteractable) return false;
    const item = this.nearestInteractable;

    if (item.kind === 'portal' && item.targetMap && item.targetSpawn) {
      this.callbacks.onPlaySfx('door');
      this.enterPortal(item.targetMap, item.targetSpawn);
      return true;
    }

    if (item.kind === 'dog') {
      const res = this.sim.befriendBrutus();
      this.callbacks.onPlaySfx(res.ok ? 'success' : 'bark');
      this.callbacks.onToast(res.messagePtBr);
      return true;
    }

    if (item.kind === 'breeding_spot' && this.currentYardHousehold && item.slotId) {
      const slot = this.currentYardHousehold.yardBreedingSlots.find((s) => s.slotId === item.slotId);
      if (slot) {
        this.callbacks.onPlaySfx('click');
        this.callbacks.onOpenYardAction(this.currentYardHousehold, slot);
        return true;
      }
    }

    if (item.kind === 'interactable') {
      const action = item.actionId ?? '';
      if (action === 'drink_coffee') {
        this.sim.drinkCoffee();
        this.callbacks.onPlaySfx('water');
        this.callbacks.onToast('Café passado na hora! +18 Fôlego, +6 Ânimo.');
        return true;
      }
      if (action === 'refill_and_sunscreen' || action === 'apply_sunscreen') {
        this.sim.applySunscreen();
        this.sim.refillSuppliesAtUbs();
        this.callbacks.onPlaySfx('success');
        this.callbacks.onToast('Protetor UV aplicado (4h) e insumos da mochila reabastecidos!');
        return true;
      }
      if (action === 'drink_water') {
        this.sim.drinkWater();
        this.callbacks.onPlaySfx('water');
        this.callbacks.onToast('Água fresquinha! +28 Hidratação.');
        return true;
      }
      if (action === 'sync_tablet') {
        const res = this.sim.syncTabletAtUbs();
        this.callbacks.onPlaySfx('stamp');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (action === 'open_route_planner') {
        this.callbacks.onPlaySfx('click');
        this.callbacks.onOpenRoutePlanner();
        return true;
      }
      if (action.startsWith('audit_chart:')) {
        const householdId = action.slice('audit_chart:'.length);
        this.callbacks.onPlaySfx('click');
        this.callbacks.onOpenChartAudit(householdId);
        return true;
      }
      if (action === 'buy_pao_queijo') {
        const res = this.sim.buyBakerySnack('pao_queijo');
        this.callbacks.onPlaySfx(res.ok ? 'success' : 'error');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (action === 'buy_marmita') {
        const res = this.sim.buyBakerySnack('marmita');
        this.callbacks.onPlaySfx(res.ok ? 'success' : 'error');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (
        action === 'mirante_rest' ||
        action === 'mercadinho_snack' ||
        action === 'farmacia_sunscreen' ||
        action === 'pastel_bigode' ||
        action === 'faculdade_aula'
      ) {
        const res = this.sim.buyCommercialService(action);
        this.callbacks.onPlaySfx(res.ok ? 'success' : 'error');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (action === 'horta_mutirao') {
        const res = this.sim.advanceHortaMutirao();
        this.applyDynamicHortaTiles();
        this.callbacks.onPlaySfx(res.ok ? 'success' : 'error');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (action === 'interfone_bloco_a' || action === 'interfone_bloco_b') {
        const block = action === 'interfone_bloco_a' ? 'bloco_a' : 'bloco_b';
        const res = this.sim.useIntercomAtParque(block);
        this.callbacks.onPlaySfx(res.ok ? 'stamp' : 'error');
        this.callbacks.onToast(res.messagePtBr);
        return true;
      }
      if (action === 'open_study_shop') {
        this.callbacks.onPlaySfx('click');
        this.callbacks.onOpenStudyShop();
        return true;
      }
      if (action === 'start_plaza_rhythm') {
        this.callbacks.onPlaySfx('click');
        this.callbacks.onStartPlazaRhythm();
        return true;
      }
      if (action === 'open_backpack') {
        this.callbacks.onPlaySfx('click');
        this.callbacks.onOpenBackpack();
        return true;
      }
      if (action === 'sleep_bed') {
        this.callbacks.onPlaySfx('success');
        this.callbacks.onSleepRequested();
        return true;
      }
    }

    if (item.kind === 'npc' && item.npcId) {
      const registry = getContentRegistry();
      const npcData = registry.npcsById[item.npcId];
      const hasEncounter = this.sim.findSocialEncounterForNpc(item.npcId);
      const npcRuntime = this.sim.getState().npcs[item.npcId];
      if (hasEncounter && !npcRuntime?.talkedToday) {
        this.callbacks.onOpenSocialEncounter(item.npcId);
        return true;
      }

      const result = this.sim.interactWithNpc(item.npcId);
      if (npcData && result) {
        this.callbacks.onOpenDialogue(
          npcData.id,
          npcData.name,
          npcData.title,
          npcData.appearance.portraitKey,
          result.messagePtBr,
          result.trust,
        );
        return true;
      }
    }

    return false;
  }

  public update(_time: number, delta: number): void {
    if (!this.ready || this.isTransitioning) return;

    this.pulseClock += delta / 1000;
    if (this.brutusScareCooldownMs > 0) {
      this.brutusScareCooldownMs = Math.max(0, this.brutusScareCooldownMs - delta);
    }

    const move = this.handleMovement();
    const inShade = this.isOutdoors && this.lighting.isPointInShade(this.player.x, this.player.y);

    this.sim.step({
      deltaSeconds: delta / 1000,
      isMoving: move.isMoving,
      isOutdoors: this.isOutdoors,
      inShade,
      staminaSlopeFactor: this.staminaSlopeFactor,
    });

    this.sim.setPlayerPosition(
      Number((this.player.x / 16).toFixed(2)),
      Number((this.player.y / 16).toFixed(2)),
      this.playerFacing,
    );

    this.player.setDepth(100 + this.player.y);
    for (const npc of this.spawnedNpcs) {
      npc.sprite.setDepth(100 + npc.sprite.y);
    }

    const state = this.sim.getState();
    this.drawEntityShadowsAndDust(delta, move.isMoving, move.isSprinting, state.settings.accessibility.reducedMotion);
    this.lighting.update(delta, state.clock.minuteOfDay, state.weather.current);
    this.updateBrutusZone(state.daily.brutusBefriendedToday, move.isSprinting);
    this.drawYardBreedingMarkers();
    this.updateNearestPrompt();

    if (this.inspectorVisible) {
      const fps = Math.round(this.game.loop.actualFps);
      const tx = Math.floor(this.player.x / 16);
      const ty = Math.floor(this.player.y / 16);
      this.inspectorText.setText(
        `F3 | FPS: ${fps} | Zona: ${this.currentZoneId} | Tile: (${tx},${ty}) | Sombra: ${inShade ? 'SIM' : 'NÃO'}`,
      );
    }
  }

  private drawEntityShadowsAndDust(
    deltaMs: number,
    isMoving: boolean,
    isSprinting: boolean,
    reducedMotion: boolean,
  ): void {
    // 1. Grounded contact shadows beneath Alex & all NPCs (Stardew/Travellers Rest grounding!)
    this.entityShadowGraphics.clear();
    this.entityShadowGraphics.fillStyle(0x1b1624, 0.34);
    this.entityShadowGraphics.fillEllipse(this.player.x, this.player.y + 3, 12, 4.5);
    for (const npc of this.spawnedNpcs) {
      this.entityShadowGraphics.fillEllipse(npc.sprite.x, npc.sprite.y + 3, 12, 4.5);
    }

    // 2. Subtle footstep dust puffs when moving outdoors
    this.dustGraphics.clear();
    if (reducedMotion) {
      this.dustPuffs = [];
      return;
    }

    if (this.isOutdoors && isMoving) {
      this.dustSpawnCooldownMs -= deltaMs;
      if (this.dustSpawnCooldownMs <= 0) {
        this.dustSpawnCooldownMs = isSprinting ? 140 : 250;
        this.dustPuffs.push({
          x: this.player.x + (Math.sin(this.pulseClock * 17) > 0 ? 2 : -2),
          y: this.player.y + 2,
          life: 0,
          maxLife: 320,
        });
      }
    }

    const alive: typeof this.dustPuffs = [];
    for (const puff of this.dustPuffs) {
      puff.life += deltaMs;
      if (puff.life >= puff.maxLife) continue;
      alive.push(puff);
      const t = puff.life / puff.maxLife;
      const alpha = (1 - t) * 0.42;
      const r = 1.4 + t * 1.6;
      this.dustGraphics.fillStyle(0xf0dcc5, alpha);
      this.dustGraphics.fillCircle(puff.x, puff.y - t * 3, r);
    }
    this.dustPuffs = alive;
  }

  private updateBrutusZone(befriended: boolean, isSprinting: boolean): void {
    this.brutusRingGraphics.clear();
    if (!this.brutusZoneRect || !this.brutusSprite) return;

    const cx = this.brutusSprite.x;
    const cy = this.brutusSprite.y - 1;
    if (!befriended) {
      // Subtle organic dotted territory ring (integrated with Brasil Solar palette!)
      const pulse = 0.22 + Math.sin(this.pulseClock * 3.5) * 0.08;
      this.brutusRingGraphics.fillStyle(0xc97449, pulse * 0.22);
      this.brutusRingGraphics.fillEllipse(cx, cy + 1, 50, 36);
      const segments = 16;
      this.brutusRingGraphics.lineStyle(1, 0xeb5e65, 0.55 + pulse * 0.5);
      for (let i = 0; i < segments; i += 2) {
        const a0 = (i / segments) * Math.PI * 2 + this.pulseClock * 0.35;
        const a1 = ((i + 1) / segments) * Math.PI * 2 + this.pulseClock * 0.35;
        this.brutusRingGraphics.lineBetween(
          cx + Math.cos(a0) * 25,
          cy + 1 + Math.sin(a0) * 18,
          cx + Math.cos(a1) * 25,
          cy + 1 + Math.sin(a1) * 18,
        );
      }

      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cx, cy);
      if (dist < 22 && isSprinting && this.brutusScareCooldownMs <= 0 && !this.sim.isPaused()) {
        this.brutusScareCooldownMs = 2400;
        const res = this.sim.triggerBrutusScare();
        this.callbacks.onPlaySfx('bark');
        this.callbacks.onToast(res.messagePtBr);
        this.player.setPosition(this.player.x - 16, this.player.y + 8);
      }
    } else {
      this.brutusRingGraphics.lineStyle(1, 0x72cf9f, 0.45);
      this.brutusRingGraphics.strokeEllipse(cx, cy + 1, 32, 22);
    }
  }

  private drawYardBreedingMarkers(): void {
    this.yardMarkersGraphics.clear();
    if (!this.currentYardHousehold) return;
    const state = this.sim.getState();
    const houseRuntime = state.households[this.currentYardHousehold.id];
    const resolved = new Set(houseRuntime?.resolvedSlotIds ?? []);
    const highContrast = state.settings.accessibility.highContrastClues;
    const reducedMotion = state.settings.accessibility.reducedMotion;

    for (const obj of this.getMapObjects()) {
      if (obj.type !== 'breeding_spot') continue;
      const slotId = String(getTiledProp(obj.properties, 'slotId') ?? '');
      const cx = obj.x + 8;
      const cy = obj.y + 4;
      if (resolved.has(slotId)) {
        // Subtle green cleared badge
        this.yardMarkersGraphics.fillStyle(0x194d44, 0.9);
        this.yardMarkersGraphics.fillCircle(cx, cy - 4, highContrast ? 5 : 4);
        this.yardMarkersGraphics.fillStyle(0x72cf9f, 0.95);
        this.yardMarkersGraphics.fillCircle(cx, cy - 4, highContrast ? 3.5 : 2.5);
      } else {
        const pulse = reducedMotion ? 0 : Math.sin(this.pulseClock * 4.5 + obj.id) * 1.4;
        const r = (highContrast ? 9.5 : 7.5) + pulse;
        if (highContrast) {
          this.yardMarkersGraphics.lineStyle(3, 0x1b1624, 0.95);
          this.yardMarkersGraphics.strokeCircle(cx, cy + 4, r + 1.5);
          this.yardMarkersGraphics.lineStyle(2.5, 0xfff0a6, 1);
          this.yardMarkersGraphics.strokeCircle(cx, cy + 4, r);
        } else {
          // Soft organic water-focus glow + orbiting tiny mosquito dots!
          this.yardMarkersGraphics.lineStyle(1.2, 0xffd15c, 0.72);
          this.yardMarkersGraphics.strokeEllipse(cx, cy + 4, r * 2.1, r * 1.6);
          this.yardMarkersGraphics.fillStyle(0x1b1624, 0.88);
          for (let m = 0; m < 3; m += 1) {
            const ang = (reducedMotion ? 0 : this.pulseClock * 3.8) + m * 2.1 + obj.id;
            const mx = Math.round(cx + Math.cos(ang) * 6);
            const my = Math.round(cy - 1 + Math.sin(ang * 1.4) * 3);
            this.yardMarkersGraphics.fillRect(mx, my, 1, 1);
          }
        }
      }
    }
  }

  private handleMovement(): { isMoving: boolean; isSprinting: boolean } {
    if (this.sim.isPaused()) {
      this.player.setVelocity(0, 0);
      this.player.anims.play(`char-alex-idle-${this.playerFacing}`, true);
      return { isMoving: false, isSprinting: false };
    }

    let vx = 0;
    let vy = 0;
    if (this.cursors?.left.isDown || this.keyA?.isDown) vx -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) vx += 1;
    if (this.cursors?.up.isDown || this.keyW?.isDown) vy -= 1;
    if (this.cursors?.down.isDown || this.keyS?.isDown) vy += 1;

    if (vx === 0 && vy === 0) {
      this.player.setVelocity(0, 0);
      this.player.anims.play(`char-alex-idle-${this.playerFacing}`, true);
      return { isMoving: false, isSprinting: false };
    }

    const isSprinting = Boolean(this.keyShift?.isDown);
    const baseSpeed = isSprinting ? 105 : 74;
    const speed = baseSpeed * this.sim.getEffectiveMoveSpeedMultiplier();
    const len = Math.hypot(vx, vy);
    this.player.setVelocity((vx / len) * speed, (vy / len) * speed);

    if (Math.abs(vx) > Math.abs(vy)) {
      this.playerFacing = vx < 0 ? 'left' : 'right';
    } else {
      this.playerFacing = vy < 0 ? 'up' : 'down';
    }
    this.player.anims.play(`char-alex-walk-${this.playerFacing}`, true);
    return { isMoving: true, isSprinting };
  }

  private updateNearestPrompt(): void {
    const interactables = this.getInteractables();
    let best: ActiveInteractable | null = null;
    let bestDist = 34;

    for (const item of interactables) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y - 4, item.worldX, item.worldY);
      if (dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    }

    this.nearestInteractable = best;
    const nextLabel = best && !this.sim.isPaused() ? best.labelPtBr : null;
    if (nextLabel !== this.lastPromptLabel) {
      this.lastPromptLabel = nextLabel;
      this.callbacks.onPromptChanged(nextLabel);
    }
  }

  private enterPortal(targetMap: string, targetSpawn: string): void {
    const registry = getContentRegistry();
    const dest = registry.maps[targetMap];
    if (!dest) return;
    const spawnObj = dest.layers
      .filter((l) => l.type === 'objectgroup')
      .flatMap((l) => l.objects)
      .find((o) => o.type === 'spawn' && getTiledProp(o.properties, 'spawnId') === targetSpawn);

    const tileX = spawnObj ? Math.floor(spawnObj.x / 16) : 10;
    const tileY = spawnObj ? Math.floor(spawnObj.y / 16) : 10;

    this.isTransitioning = true;
    this.player.setVelocity(0, 0);
    if (this.sim.getState().settings.accessibility.reducedMotion) {
      this.sim.travelToZone(targetMap, tileX, tileY, 'down');
      this.loadZone(targetMap, tileX, tileY, 'down');
      this.isTransitioning = false;
      return;
    }
    this.cameras.main.fadeOut(160, 27, 22, 36);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.sim.travelToZone(targetMap, tileX, tileY, 'down');
      this.loadZone(targetMap, tileX, tileY, 'down');
      this.cameras.main.fadeIn(160, 27, 22, 36);
      this.isTransitioning = false;
    });
  }

  private getMapObjects(): TiledObjectData[] {
    if (!this.currentMapData) return [];
    return this.currentMapData.layers
      .filter((l) => l.type === 'objectgroup')
      .flatMap((l) => l.objects);
  }

  private drawInspectorGeometry(): void {
    this.inspectorGraphics.clear();
    if (!this.currentMapData) return;

    const w = this.currentMapData.width * 16;
    const h = this.currentMapData.height * 16;

    this.inspectorGraphics.lineStyle(1, 0x9ee0f7, 0.15);
    for (let x = 0; x <= w; x += 16) this.inspectorGraphics.lineBetween(x, 0, x, h);
    for (let y = 0; y <= h; y += 16) this.inspectorGraphics.lineBetween(0, y, w, y);

    for (const obj of this.getMapObjects()) {
      const color =
        obj.type === 'portal'
          ? 0xf2a638
          : obj.type === 'shade_zone'
            ? 0x72cf9f
            : obj.type === 'breeding_spot'
              ? 0xffd15c
              : 0xeb5e65;
      this.inspectorGraphics.lineStyle(1, color, 0.9);
      this.inspectorGraphics.strokeRect(obj.x, obj.y, Math.max(8, obj.width), Math.max(8, obj.height));
    }
  }
}
