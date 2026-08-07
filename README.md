# Monitor de Mercado USDJPY

Painel web gratuito em **HTML + CSS + JavaScript** para acompanhar o USDJPY com estimativa de agressão de volume, zonas de liquidez, absorção e possíveis alertas de compra/venda.

> Aviso: Forex spot é descentralizado e não possui volume real centralizado. Este projeto usa tick volume e comportamento do preço para fins educacionais; não é recomendação financeira.

## Recursos

- Dashboard responsivo para GitHub Pages, Netlify ou servidor estático.
- Gráfico com preço e tick volume usando Chart.js.
- Cálculo de pressão compradora/vendedora por direção do candle, posição do fechamento e volume relativo.
- Detecção de volume anormal versus média dos últimos 20 candles.
- Marcação de liquidez acima/abaixo por máximas e mínimas recentes.
- Leitura de absorção quando há muito volume com pouco deslocamento.
- Alertas visuais e som opcional no navegador.
- Simulador integrado para demonstração sem API.

## Arquivos

```text
.
├── index.html
├── style.css
├── script.js
└── README.md
```

## Como usar localmente

Abra `index.html` no navegador ou rode um servidor estático:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Publicação grátis

### GitHub Pages

1. Envie os arquivos para um repositório no GitHub.
2. Vá em **Settings > Pages**.
3. Escolha a branch e a pasta raiz.
4. Abra o link gerado pelo GitHub Pages.

### Netlify

1. Entre no Netlify.
2. Clique em **Add new site > Deploy manually**.
3. Arraste a pasta do projeto.
4. Use o link público gerado.


## Branch `main` e patch para baixar tudo

O projeto não precisa ficar dentro de uma pasta chamada `main`. No GitHub, `main` normalmente é o nome da branch principal do repositório. Para publicar no GitHub Pages, deixe `index.html`, `style.css` e `script.js` na raiz da branch escolhida em **Settings > Pages**.

Também foi incluído o arquivo `monitor-usdjpy.patch`, que contém o patch completo do monitor. Ele serve para baixar/copiar tudo de uma vez e aplicar em outro repositório:

```bash
git apply monitor-usdjpy.patch
```

Se preferir baixar pelo navegador, abra o arquivo `monitor-usdjpy.patch` no GitHub e clique em **Download raw file**.

## Dados em tempo real

O projeto já possui uma constante no `script.js`:

```js
const DATA_FEED_URL = "";
```

Para usar dados reais, altere para o WebSocket do seu backend Python/MT5, por exemplo:

```js
const DATA_FEED_URL = "wss://sua-api.example.com/usdjpy";
```

Formato esperado por mensagem:

```json
{
  "price": 146.25,
  "bid": 146.245,
  "ask": 146.255,
  "tickVolume": 180,
  "time": 1786000000000
}
```

Se `DATA_FEED_URL` estiver vazio ou falhar, o painel ativa uma simulação para demonstrar a interface.
