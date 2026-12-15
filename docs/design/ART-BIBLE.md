# Art Bible — *Little English Adventure* (`CR-02 / W01-A`)

## 1. Direção Visual
- **Estética**: ilustração 2D acolhedora inspirada em mangá infantil *slice-of-life* e casas interativas estilo *Avatar World* / *Toca Boca*.
- **Regra de traço**: contornos arredondados e uniformes em marrom-escuro suave (`#4A3728`, espessura proporcional `3–4px` em cena `1024x768`), evitando preto puro (`#000000`).
- **Iluminação**: luz diurna quente (`#FFF3B0` suave) vinda da janela; modo aconchego noturno/abajur com halo dourado (`#FBE7B2`) sem escurecer a legibilidade infantil.

## 2. Paleta Oficial
| Token | Hex | Uso |
|---|---|---|
| `--paper` | `#FFF8EE` | Fundo quente, balões de fala, cartões |
| `--ink` | `#3C3433` | Texto principal e alto contraste (`>= 4.5:1`) |
| `--outline` | `#4A3728` | Contorno de personagens, móveis e props |
| `--coral` | `#D97757` | Botões primários de ação (*Let's Play!*) |
| `--sage` | `#AED8B2` / `#D5E9D4` | Lenço da gatinha, acentos naturais, sucesso |
| `--sky` | `#9ECAE8` / `#D7EAF4` | Céu, janelas, água, botões secundários |
| `--peach` | `#F6D6C8` | Paredes acolhedoras, roupas, bochechas |
| `--gold` | `#F3C65F` | Estrelas, recompensas, luz da luminária |

## 3. Proporções e Legibilidade no iPad
- Resolução lógica do palco: **`1024 × 768` (4:3)** com `Phaser.Scale.FIT`, adaptando-se perfeitamente à tela do iPad 9ª e 10ª geração.
- Alvos interativos mínimos: **`>= 44 × 44 px`** em tela real (`>= 60 × 60 px` preferencial para móveis e objetos arrastáveis).
