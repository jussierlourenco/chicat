# Skeletal Animation Spec — Rigging Modular & Compatibilidade Spine (`CR-02 / W01-A`)

## 1. Arquitetura de Rigging no Phaser 3
Cada personagem principal usa uma árvore hierárquica de `Phaser.GameObjects.Container`:
- `KittenRig`: `root` → `shadow`, `tail`, `bodyGroup` (torso + patas + lenço), `headGroup` (orelhas + face + olhos abertos/fechados + boca + `sleepPose`).
- `ExplorerRig`: `root` → `shadow`, `bodyGroup` (pernas + vestido intercambiável + braço esquerdo + cabeça + olhos), `armRight` (pivot no ombro para aceno).

## 2. Otimização de Desempenho (`bakeTexture`)
- Partes vetoriais são rasterizadas uma única vez via `g.generateTexture(key, w, h)` e reutilizadas como `Phaser.GameObjects.Image`, evitando retesselação WebGL a 60 FPS.

## 3. Caminho Futuro para Spine 2D
- Caso arquivos `.json`/`.atlas` do Spine sejam fornecidos no futuro, o rig modular pode ser substituído por `@esotericsoftware/spine-phaser` mantendo exatamente a mesma interface de estados (`idle`, `walk`, `jump`, `sleep`, `happy`, `celebrate`).
