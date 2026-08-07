const DATA_FEED_URL = ""; // Ex.: "wss://sua-api.example.com/usdjpy"
const MAX_POINTS = 80;
const state = { candles: [], sound: false, chart: null };

const $ = (id) => document.getElementById(id);
const formatPrice = (value) => Number(value).toFixed(3);
const avg = (items) => items.reduce((sum, item) => sum + item, 0) / Math.max(items.length, 1);

function seedMarket() {
  let price = 146.25;
  for (let index = 0; index < 35; index += 1) {
    const open = price;
    const delta = (Math.random() - 0.48) * 0.055;
    const close = open + delta;
    const high = Math.max(open, close) + Math.random() * 0.025;
    const low = Math.min(open, close) - Math.random() * 0.025;
    const tickVolume = Math.round(60 + Math.random() * 90);
    pushCandle({ price: close, bid: close - 0.005, ask: close + 0.005, tickVolume, high, low, open, time: Date.now() - (35 - index) * 1000 }, false);
    price = close;
  }
}

function pushCandle(tick, render = true) {
  const previous = state.candles.at(-1);
  const open = tick.open ?? previous?.close ?? tick.price;
  const close = tick.price;
  const high = tick.high ?? Math.max(open, close);
  const low = tick.low ?? Math.min(open, close);
  const candle = { open, close, high, low, bid: tick.bid ?? close - 0.005, ask: tick.ask ?? close + 0.005, tickVolume: tick.tickVolume ?? 1, time: tick.time ?? Date.now() };
  state.candles.push(candle);
  if (state.candles.length > MAX_POINTS) state.candles.shift();
  if (render) updateDashboard();
}

function analyseMarket() {
  const candles = state.candles;
  const last = candles.at(-1);
  const recent = candles.slice(-20);
  const volumeAverage = avg(recent.map((candle) => candle.tickVolume));
  const volumeRatio = last.tickVolume / Math.max(volumeAverage, 1);
  const range = Math.max(last.high - last.low, 0.001);
  const closePosition = (last.close - last.low) / range;
  const direction = last.close >= last.open ? 1 : -1;
  const displacement = Math.abs(last.close - last.open) / range;
  const buyPressure = Math.round(Math.min(100, (direction > 0 ? 45 : 12) + closePosition * 35 + volumeRatio * 10));
  const sellPressure = Math.round(Math.min(100, (direction < 0 ? 45 : 12) + (1 - closePosition) * 35 + volumeRatio * 10));
  const highs = recent.map((candle) => candle.high);
  const lows = recent.map((candle) => candle.low);
  const upperLiquidity = Math.max(...highs);
  const lowerLiquidity = Math.min(...lows);
  const absorption = volumeRatio > 1.8 && displacement < 0.32;

  let signal = "neutral";
  let text = "Aguardar: ainda sem confluência suficiente entre volume, direção e liquidez.";
  let confidence = Math.round(Math.max(buyPressure, sellPressure) * Math.min(volumeRatio / 2.2, 1));

  if (volumeRatio > 1.6 && buyPressure > 68 && last.close > upperLiquidity - range * 0.7) {
    signal = "buy";
    text = "Possível compra: agressão compradora com volume acima da média e pressão em região de liquidez superior.";
  } else if (volumeRatio > 1.6 && sellPressure > 68 && last.close < lowerLiquidity + range * 0.7) {
    signal = "sell";
    text = "Possível venda: agressão vendedora com volume acima da média e pressão em região de liquidez inferior.";
  } else if (absorption) {
    text = "Possível absorção: volume alto com pouco deslocamento. Espere rompimento ou rejeição antes de agir.";
    confidence = Math.min(confidence, 58);
  }

  return { last, volumeRatio, buyPressure, sellPressure, upperLiquidity, lowerLiquidity, absorption, signal, text, confidence };
}

function updateDashboard() {
  const analysis = analyseMarket();
  $("lastPrice").textContent = formatPrice(analysis.last.close);
  $("lastUpdate").textContent = new Date(analysis.last.time).toLocaleTimeString("pt-BR");
  $("buyPressure").textContent = `${analysis.buyPressure}%`;
  $("sellPressure").textContent = `${analysis.sellPressure}%`;
  $("buyMeter").style.width = `${analysis.buyPressure}%`;
  $("sellMeter").style.width = `${analysis.sellPressure}%`;
  $("volumeRatio").textContent = `${analysis.volumeRatio.toFixed(1)}x`;
  $("volumeStatus").textContent = analysis.volumeRatio > 2 ? "Volume institucional provável" : analysis.volumeRatio > 1.4 ? "Volume acima da média" : "Sem anomalia";
  $("spread").textContent = (analysis.last.ask - analysis.last.bid).toFixed(3);
  $("upperLiquidity").textContent = formatPrice(analysis.upperLiquidity);
  $("lowerLiquidity").textContent = formatPrice(analysis.lowerLiquidity);
  $("absorption").textContent = analysis.absorption ? "Sim" : "Não";
  $("confidence").textContent = `${analysis.confidence}%`;
  $("signalBadge").className = `signal ${analysis.signal}`;
  $("signalBadge").textContent = analysis.signal === "buy" ? "COMPRA" : analysis.signal === "sell" ? "VENDA" : "NEUTRO";
  $("signalText").textContent = analysis.text;
  updateChart();
  if (state.sound && analysis.signal !== "neutral" && analysis.confidence > 65) beep();
}

function createChart() {
  const ctx = $("marketChart");
  state.chart = new Chart(ctx, {
    type: "line",
    data: { labels: [], datasets: [
      { label: "USDJPY", data: [], borderColor: "#5799ff", tension: .28, yAxisID: "y" },
      { label: "Tick volume", data: [], type: "bar", backgroundColor: "rgba(46,229,157,.22)", yAxisID: "volume" }
    ] },
    options: { responsive: true, interaction: { mode: "index", intersect: false }, scales: { y: { ticks: { color: "#94a8c7" } }, volume: { position: "right", grid: { display: false }, ticks: { color: "#94a8c7" } }, x: { ticks: { color: "#94a8c7", maxTicksLimit: 8 } } }, plugins: { legend: { labels: { color: "#eaf2ff" } } } }
  });
}

function updateChart() {
  const labels = state.candles.map((candle) => new Date(candle.time).toLocaleTimeString("pt-BR"));
  state.chart.data.labels = labels;
  state.chart.data.datasets[0].data = state.candles.map((candle) => candle.close);
  state.chart.data.datasets[1].data = state.candles.map((candle) => candle.tickVolume);
  state.chart.update("none");
}

function beep() {
  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  oscillator.frequency.value = 880;
  oscillator.connect(audio.destination);
  oscillator.start();
  setTimeout(() => { oscillator.stop(); audio.close(); }, 120);
}

function startFeed() {
  if (DATA_FEED_URL) {
    const socket = new WebSocket(DATA_FEED_URL);
    socket.addEventListener("message", (event) => pushCandle(JSON.parse(event.data)));
    socket.addEventListener("error", () => startSimulation());
    return;
  }
  startSimulation();
}

function startSimulation() {
  setInterval(() => {
    const last = state.candles.at(-1);
    const impulse = Math.random() > 0.88 ? (Math.random() > 0.5 ? 1 : -1) * 0.12 : 0;
    const price = last.close + (Math.random() - 0.5) * 0.045 + impulse;
    const tickVolume = Math.round(55 + Math.random() * 115 + Math.abs(impulse) * 1400);
    pushCandle({ price, bid: price - 0.005, ask: price + 0.005, tickVolume });
  }, 1200);
}

$("soundToggle").addEventListener("click", () => {
  state.sound = !state.sound;
  $("soundToggle").textContent = state.sound ? "🔔 Som ligado" : "🔕 Som desligado";
});

seedMarket();
createChart();
updateDashboard();
startFeed();
