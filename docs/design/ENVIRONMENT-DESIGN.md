# Environment Design — Arquitetura em 5 Camadas (`CR-02 / W01-A`)

Uma imagem única achatada impede abrir gavetas, mover brinquedos ou colocar a gatinha na cama. Todo cômodo do *ChiCat* deve separar estritamente **5 camadas independentes**:

| Camada | `depth` Phaser | Conteúdo | Interatividade |
|---|---|---|---|
| **0 — Casca do Cômodo** | `0` | Parede, rodapé e piso vazios | Nenhuma (fundo limpo, sem móveis desenhados) |
| **1 — Arquitetura & Aberturas** | `5–10` | Janela (cortinas abertas/fechadas), tapete, raios de sol | Tocar na janela alterna luz natural e borboletas |
| **2 — Móveis Articulados** | `12–16` | Cama, armário/gaveteiro, mesa de cabeceira, luminária | Portas/gavetas alternam estado `open/closed`; cama aceita personagens/travesseiro |
| **3 — Personagens** | `18–25` | `ExplorerRig` (`18`) e `KittenRig` (`20`) | Toque direto, caminhada até alvo, sono na cama, troca de roupa |
| **4 — Objetos Manipuláveis** | `26–35` | Livro, bola, travesseiro, leite, tigela, camisa | Arrastar e soltar livremente (`drag`), encaixe em zonas (*snap*), áudio `en-US` |
| **5 — Iluminação & FX** | `40–60` | Halo da luminária, poeira dourada, corações, `Zzz`, estrelas | Feedback imediato; reduzido quando `reducedMotion = true` |
