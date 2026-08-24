// ---------------- DATA ----------------
const STORAGE_TOTAL_M2 = 240;
const STORAGE_USED_M2 = 132;
const STORAGE_PCT = Math.round((STORAGE_USED_M2 / STORAGE_TOTAL_M2) * 100);

const COMING_SOON_NAV = new Set(['storage', 'monitoring', 'analytics', 'alerts', 'reports']);

const BATCH_PRODUCTS = [
  'Ripe Mango', 'Grafted Mango Seedlings', 'Unripe Mango', 'Dried Mango',
  'Overripe Mango (for processing)', 'Mango Pulp', 'Frozen Mango Chunks',
  'Mango Puree', 'Pickled Mango', 'Green Mango', 'Alphonso Mango',
  'Kent Mango', 'Tommy Atkins Mango', 'Mango Slices', 'Mango Jam Base',
  'Dehydrated Mango', 'Mango Powder', 'Organic Mango', 'Export Grade Mango',
  'Mango Concentrate', 'Semi-dried Mango', 'Mango Nectar Base', 'Baby Mango',
  'Mango Fiber', 'Candied Mango', 'Mango Wine Base', 'Mango Compote',
];

function formatBatchUpdated(dayOffset, hour, minute){
  const d = new Date(2026, 6, 31, hour, minute);
  d.setDate(d.getDate() - dayOffset);
  return new Intl.DateTimeFormat('en-GB', {
    day:'2-digit', month:'2-digit', year:'numeric',
    hour:'numeric', minute:'2-digit', hour12:true,
  }).format(d);
}

function generateBatches(){
  const list = [];
  for(let i = 1; i <= 27; i++){
    const id = `BT${String(i).padStart(3, '0')}`;
    if(i === 3){
      list.push({
        id, product:'Unripe Mango', icon:'box', qty:'200 kg', temp:'21.0 °C', hum:'58%',
        fifo:'At Risk', ok:false, updated:formatBatchUpdated(0, 10, 35),
        capacity:'20 m²', reason:'Temperature above target range',
      });
      continue;
    }
    const tempVal = (16 + ((i * 7) % 35) / 10).toFixed(1);
    const humVal = 50 + (i % 5);
    list.push({
      id,
      product: BATCH_PRODUCTS[i - 1],
      icon:'box',
      qty:`${120 + (i * 17) % 330} kg`,
      temp:`${tempVal} °C`,
      hum:`${humVal}%`,
      fifo:'Compliant',
      ok:true,
      updated: formatBatchUpdated(i % 4, 9 + (i % 3), 10 + (i % 50)),
      capacity:`${4 + (i % 7)} m²`,
      reason:'—',
    });
  }
  return list;
}

const batches = generateBatches();

function computeAvgTemp(){
  const sum = batches.reduce((acc, b) => acc + parseFloat(b.temp), 0);
  return (sum / batches.length).toFixed(1);
}

function computeAvgHum(){
  const sum = batches.reduce((acc, b) => acc + parseInt(b.hum, 10), 0);
  return Math.round(sum / batches.length);
}

function buildStats(){
  const avgTemp = computeAvgTemp();
  const avgHum = computeAvgHum();
  const alertCount = batches.filter(b => !b.ok).length;
  return [
    {icon:'factory', color:'var(--secondary)', bg:'rgba(239,108,0,.12)', label:'Storage Used', value:`${STORAGE_USED_M2} / ${STORAGE_TOTAL_M2} m²`, sub:`${STORAGE_PCT}% of capacity`, subClass:''},
    {icon:'archive', color:'var(--success)', bg:'rgba(76,175,80,.12)', label:'Stored Batches', value:String(batches.length), sub:'Total batches', subClass:''},
    {icon:'thermometer', color:'var(--primary)', bg:'rgba(10,130,118,.12)', label:'Avg Temperature', value:`${avgTemp} °C`, sub:'Target: 15 – 20 °C', subClass:'good'},
    {icon:'droplet', color:'var(--primary)', bg:'rgba(10,130,118,.12)', label:'Avg Humidity', value:`${avgHum}%`, sub:'Target: 50 – 55%', subClass:'good'},
    {icon:'trending-up', color:'var(--success)', bg:'rgba(76,175,80,.12)', label:'Recovery Rate', value:'80%', sub:'Target: ≥ 80%', subClass:'good'},
    {icon:'alert-circle', color:'var(--danger)', bg:'rgba(198,40,40,.12)', label:'Active Alerts', value:String(alertCount), sub:'Requires attention', subClass:'warn', clickable:true},
  ];
}

const stats = buildStats();

const sensors = [
  {icon:'thermometer', bg:'rgba(239,108,0,.12)', name:'Temperature Sensor', value:`${computeAvgTemp()} °C`, status:'Online', ok:true},
  {icon:'droplet', bg:'rgba(10,130,118,.12)', name:'Humidity Sensor', value:`${computeAvgHum()}%`, status:'Online', ok:true},
  {icon:'wifi', bg:'rgba(198,40,40,.12)', name:'IoT Gateway', value:'', status:'Not Installed', ok:false},
];

const navItems = [
  {id:'overview', icon:'layout-dashboard', label:'Overview'},
  {id:'storage', icon:'archive', label:'Storage'},
  {id:'batches', icon:'package', label:'Batches'},
  {id:'scenario', icon:'git-compare-arrows', label:'Scenario Analysis'},
  {id:'monitoring', icon:'monitor', label:'Monitoring'},
  {id:'analytics', icon:'bar-chart-3', label:'Analytics'},
  {id:'alerts', icon:'bell', label:'Alerts'},
  {id:'reports', icon:'file-text', label:'Reports'},
  {id:'settings', icon:'settings', label:'Settings'},
];

// ---------------- TOASTS ----------------
function showToast(message, duration = 3500){
  const container = document.getElementById('toastContainer');
  if(!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    toast.addEventListener('transitionend', () => toast.remove(), {once:true});
  }, duration);
}

// ---------------- THEME ----------------
function getCssVar(name){
  const bodyValue = getComputedStyle(document.body).getPropertyValue(name).trim();
  if(bodyValue) return bodyValue;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function getGaugeColorForPct(pct){
  if(pct <= 70) return getCssVar('--success');
  if(pct <= 90) return getCssVar('--secondary');
  return getCssVar('--danger');
}

function hexToRgba(hex, alpha){
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function cssColorToRgba(color, alpha){
  if(color.startsWith('#')) return hexToRgba(color, alpha);
  if(color.startsWith('rgb')){
    const nums = color.match(/[\d.]+/g);
    if(nums && nums.length >= 3) return `rgba(${nums[0]},${nums[1]},${nums[2]},${alpha})`;
  }
  return color;
}

let gaugeChart, tempChart, humChart, scenarioChart;

function updateChartTheme(){
  if(!gaugeChart || !tempChart || !humChart) return;

  const textColor = getCssVar('--text');
  const gridColor = getCssVar('--panel-border');
  const secondary = getCssVar('--secondary');
  const primary = getCssVar('--primary');
  const success = getCssVar('--success');
  const fillColor = getGaugeColorForPct(STORAGE_PCT);

  Chart.defaults.color = textColor;

  gaugeChart.data.datasets[0].backgroundColor = [fillColor, gridColor];
  gaugeChart.update('none');

  [tempChart, humChart].forEach(chart => {
    chart.options.scales.y.grid.color = gridColor;
    chart.options.scales.y.ticks = { ...chart.options.scales.y.ticks, color: textColor };
    chart.options.scales.x.ticks = { ...chart.options.scales.x.ticks, color: textColor };
    chart.options.plugins.legend.labels.color = textColor;
    chart.update('none');
  });

  tempChart.data.datasets[0].borderColor = secondary;
  tempChart.data.datasets[0].backgroundColor = cssColorToRgba(secondary, 0.18);
  tempChart.data.datasets[1].borderColor = success;
  tempChart.update('none');

  humChart.data.datasets[0].borderColor = primary;
  humChart.data.datasets[0].backgroundColor = cssColorToRgba(primary, 0.18);
  humChart.data.datasets[1].borderColor = success;
  humChart.update('none');

  updateScenarioChartTheme();
}

function updateScenarioChartTheme(){
  if(!scenarioChart) return;
  const textColor = getCssVar('--text');
  const gridColor = getCssVar('--panel-border');
  const secondary = getCssVar('--secondary');
  const success = getCssVar('--success');

  scenarioChart.options.scales.y.grid.color = gridColor;
  scenarioChart.options.scales.x.ticks.color = textColor;
  scenarioChart.options.scales.y.ticks.color = textColor;
  scenarioChart.options.plugins.legend.labels.color = textColor;

if(scenarioChart.options.scales.x.title){
  scenarioChart.options.scales.x.title.color = textColor;
}

if(scenarioChart.options.scales.y.title){
  scenarioChart.options.scales.y.title.color = textColor;
}

  if(scenarioChart.data.datasets[0]){
    scenarioChart.data.datasets[0].backgroundColor = cssColorToRgba(secondary, 0.85);
  }
  if(scenarioChart.data.datasets[1]){
    scenarioChart.data.datasets[1].backgroundColor = cssColorToRgba(success, 0.85);
  }
  scenarioChart.update('none');
}

function initTheme(){
  const storedTheme = localStorage.getItem('cropcore-theme');
  const theme = storedTheme === 'dark' ? 'dark' : 'light';
  applyTheme(theme, false);
}

function applyTheme(theme, refreshCharts = true){
  if(theme === 'dark'){
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
  localStorage.setItem('cropcore-theme', theme);
  const toggle = document.getElementById('themeToggle');
  if(toggle) toggle.checked = theme === 'dark';
  if(refreshCharts) updateChartTheme();
}

function toggleTheme(){
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('cropcore-theme', isDark ? 'dark' : 'light');
  const toggle = document.getElementById('themeToggle');
  if(toggle) toggle.checked = isDark;
  updateChartTheme();
}

// ---------------- TOPBAR CLOCK ----------------
function initTopbarClock(){
  const dateEl = document.getElementById('topbarDate');
  const timeEl = document.getElementById('topbarTime');
  if(!dateEl || !timeEl) return;

  function tick(){
    const now = new Date();
    dateEl.textContent = new Intl.DateTimeFormat('en-US', {month:'long', year:'numeric'}).format(now);
    timeEl.textContent = new Intl.DateTimeFormat('en-US', {hour:'numeric', minute:'2-digit', hour12:true}).format(now);
  }
  tick();
  setInterval(tick, 60000);
}

// ---------------- RENDER NAV ----------------
const navEl = document.getElementById('nav');

function refreshLucideIcons(){
  if(window.lucide){ lucide.createIcons({ width: 18, height: 18, strokeWidth: 1.8, color:'currentColor' }); }
}

navItems.forEach(item=>{
  const d = document.createElement('div');
  d.className = 'nav-item' + (item.id==='overview' ? ' active' : '');
  d.id = 'nav-'+item.id;
  const soonBadge = COMING_SOON_NAV.has(item.id) ? '<span class="nav-soon-badge">Soon</span>' : '';
  d.innerHTML = `<span class="nav-icon"><i data-lucide="${item.icon}"></i></span><span class="nav-label">${item.label}</span>${soonBadge}`;
  d.onclick = ()=>setPage(item.id);
  navEl.appendChild(d);
});
refreshLucideIcons();

function setPage(id){
  if(COMING_SOON_NAV.has(id)){
    showToast('This section is coming soon');
    navItems.forEach(i => document.getElementById('nav-'+i.id).classList.toggle('active', i.id === currentPage));
    closeSidebar();
    return;
  }

  navItems.forEach(i=>document.getElementById('nav-'+i.id).classList.remove('active'));
  document.getElementById('nav-'+id).classList.add('active');
  const overview = document.getElementById('overviewPage');
  const other = document.getElementById('otherPage');
  const titleEl = document.getElementById('pageTitle');
  const subEl = document.getElementById('pageSub');
  const labels = {
    overview:['Crop Storage Dashboard','Farm Sustainable Management System'],
    storage:['Storage','Zones, capacity and environmental targets'],
    batches:['Batches','All stored batches and their status'],
    scenario:['What-if Scenario Analysis','Simulate investment hypotheses and projected ROI'],
    monitoring:['Monitoring','Live sensor feed and thresholds'],
    analytics:['Analytics','Loss trends and performance over time'],
    alerts:['Alerts','Active and past alerts'],
    reports:['Reports','Exportable weekly and monthly reports'],
    settings:['Settings','Dashboard configuration'],
  };
  titleEl.textContent = labels[id][0];
  subEl.textContent = labels[id][1];
  if(id==='overview'){
    overview.classList.remove('is-hidden'); other.classList.add('is-hidden');
  } else if(id==='batches'){
    overview.classList.add('is-hidden'); other.classList.remove('is-hidden');
    renderBatchesPage();
  } else if(id==='scenario'){
    overview.classList.add('is-hidden'); other.classList.remove('is-hidden');
    renderScenarioPage();
  } else if(id==='settings'){
    overview.classList.add('is-hidden'); other.classList.remove('is-hidden');
    renderSettingsPage();
  }
  currentPage = id;
  toggleSearchVisibility(id);
  closeSidebar();
  window.scrollTo(0, 0);
}

let activeQuery = '';
let currentPage = 'overview';

// ---------------- SCENARIO ANALYSIS ----------------
const SCENARIO_CONSTANTS = {
  COST_PER_M2: 150000,
  COST_PER_SENSOR: 25000,
  COST_COOLING: 2000000,
  COST_SOLAR: 3500000,
  TONNES_PER_M2: 1.5,
  BASE_LOSS_PCT: 8,
  SENSOR_LOSS_REDUCTION: 0.5,
  MAX_EFFECTIVE_SENSORS: 10,
  COOLING_RELATIVE_REDUCTION: 0.30,
  PRICE_PER_TONNE: 250000,
  ANNUAL_ELECTRICITY: 1500000,
  SOLAR_SAVINGS_PCT: 0.80,
  BASE_STORAGE_M2: STORAGE_USED_M2,
  // Prototype assumptions; replace with validated operational data.
  PROJECTION_YEARS: 5,
  UNMET_STORAGE_DEMAND_TONNES: 20,
  CONTRIBUTION_MARGIN_PER_TONNE: 50000,
  ANNUAL_STORAGE_MAINTENANCE_PER_M2: 3600,
  SENSOR_MAINTENANCE_RATE: 0.10,
  ANNUAL_COOLING_OPERATING_COST: 600000,
  ANNUAL_SOLAR_MAINTENANCE_RATE: 0.02,
};

const SCENARIO_PRESETS = {
  small: { storageM2: 50, sensors: 10, cooling: false, solar: false },
  full: { storageM2: 150, sensors: 30, cooling: true, solar: true },
  solar: { storageM2: 0, sensors: 0, cooling: false, solar: true },
};

const scenarioState = { ...SCENARIO_PRESETS.small };

function formatFcfa(amount){
  return `${new Intl.NumberFormat('en-US').format(Math.round(amount))} FCFA`;
}

function formatTonnes(tonnes){
  return `${tonnes.toFixed(1)} t`;
}

function computeScenario(inputs){
  const { storageM2, sensors, cooling, solar } = inputs;

  const investmentCost =
    storageM2 * SCENARIO_CONSTANTS.COST_PER_M2 +
    sensors * SCENARIO_CONSTANTS.COST_PER_SENSOR +
    (cooling ? SCENARIO_CONSTANTS.COST_COOLING : 0) +
    (solar ? SCENARIO_CONSTANTS.COST_SOLAR : 0);

  const additionalCapacity = storageM2 * SCENARIO_CONSTANTS.TONNES_PER_M2;

  const usedAdditionalCapacity = Math.min(
    additionalCapacity,
    SCENARIO_CONSTANTS.UNMET_STORAGE_DEMAND_TONNES
  );

  const baseAnnualThroughput = SCENARIO_CONSTANTS.BASE_STORAGE_M2 * SCENARIO_CONSTANTS.TONNES_PER_M2;
  const annualThroughput = baseAnnualThroughput + usedAdditionalCapacity;

  let lossRate = SCENARIO_CONSTANTS.BASE_LOSS_PCT;
  const effectiveSensors = Math.min(sensors, SCENARIO_CONSTANTS.MAX_EFFECTIVE_SENSORS);
  lossRate -= effectiveSensors * SCENARIO_CONSTANTS.SENSOR_LOSS_REDUCTION;
  lossRate = Math.max(0, lossRate);
  if(cooling) lossRate *= (1 - SCENARIO_CONSTANTS.COOLING_RELATIVE_REDUCTION);

  const lossReduction = SCENARIO_CONSTANTS.BASE_LOSS_PCT - lossRate;

  const avoidedLossValue = annualThroughput * SCENARIO_CONSTANTS.PRICE_PER_TONNE * (lossReduction / 100);

  const capacityBenefit = usedAdditionalCapacity * SCENARIO_CONSTANTS.CONTRIBUTION_MARGIN_PER_TONNE;

  const energySavings = solar
    ? SCENARIO_CONSTANTS.ANNUAL_ELECTRICITY * SCENARIO_CONSTANTS.SOLAR_SAVINGS_PCT
    : 0;

  const annualGrossBenefit = avoidedLossValue + capacityBenefit + energySavings;
  const annualBenefit = annualGrossBenefit;

  const storageMaintenance = storageM2 * SCENARIO_CONSTANTS.ANNUAL_STORAGE_MAINTENANCE_PER_M2;
  const sensorMaintenance = sensors * SCENARIO_CONSTANTS.COST_PER_SENSOR * SCENARIO_CONSTANTS.SENSOR_MAINTENANCE_RATE;
  const coolingOperatingCost = cooling ? SCENARIO_CONSTANTS.ANNUAL_COOLING_OPERATING_COST : 0;
  const solarMaintenance = solar ? SCENARIO_CONSTANTS.COST_SOLAR * SCENARIO_CONSTANTS.ANNUAL_SOLAR_MAINTENANCE_RATE : 0;

  const annualOperatingCost =
    storageMaintenance +
    sensorMaintenance +
    coolingOperatingCost +
    solarMaintenance;

  const annualNetBenefit = annualGrossBenefit - annualOperatingCost;

  let breakEvenMonths;
  if(investmentCost > 0 && annualNetBenefit > 0){
    breakEvenMonths = Math.ceil(investmentCost / (annualNetBenefit / 12));
  } else if(investmentCost === 0 && annualNetBenefit > 0){
    breakEvenMonths = 0;
  } else {
    breakEvenMonths = null;
  }

  const paybackYears = breakEvenMonths !== null ? breakEvenMonths / 12 : null;

  const projectionMonths = SCENARIO_CONSTANTS.PROJECTION_YEARS * 12;

  const fiveYearCumulativeCost =
    investmentCost +
    annualOperatingCost * SCENARIO_CONSTANTS.PROJECTION_YEARS;

  const fiveYearCumulativeBenefit =
    annualGrossBenefit * SCENARIO_CONSTANTS.PROJECTION_YEARS;

  const fiveYearNetGain = fiveYearCumulativeBenefit - fiveYearCumulativeCost;

  const yearlyProjection = [];
  for(let year = 1; year <= SCENARIO_CONSTANTS.PROJECTION_YEARS; year++){
    const cumulativeCost = investmentCost + annualOperatingCost * year;
    const cumulativeBenefit = annualGrossBenefit * year;
    yearlyProjection.push({
      year,
      cumulativeCost,
      cumulativeBenefit,
      cumulativeNet: cumulativeBenefit - cumulativeCost,
    });
  }

  const profitableWithinHorizon =
    breakEvenMonths !== null &&
    breakEvenMonths <= projectionMonths &&
    fiveYearNetGain >= 0;

  return {
    investmentCost,
    additionalCapacity,
    lossReduction,
    annualBenefit,
    paybackYears,
    avoidedLossValue,
    energySavings,
    usedAdditionalCapacity,
    baseAnnualThroughput,
    annualThroughput,
    capacityBenefit,
    annualGrossBenefit,
    storageMaintenance,
    sensorMaintenance,
    coolingOperatingCost,
    solarMaintenance,
    annualOperatingCost,
    annualNetBenefit,
    breakEvenMonths,
    projectionMonths,
    fiveYearCumulativeCost,
    fiveYearCumulativeBenefit,
    fiveYearNetGain,
    yearlyProjection,
    profitableWithinHorizon,
  };
}

function destroyScenarioChart(){
  if(scenarioChart){
    scenarioChart.destroy();
    scenarioChart = null;
  }
}

function initScenarioChart(){
  destroyScenarioChart();
  const canvas = document.getElementById('scenarioChart');
  if(!canvas) return;

  const textColor = getCssVar('--text');
  const gridColor = getCssVar('--panel-border');
  const secondary = getCssVar('--secondary');
  const success = getCssVar('--success');
  const results = computeScenario(scenarioState);

  scenarioChart = new Chart(canvas, {
    type:'bar',
    data:{
      labels: results.yearlyProjection.map(item => `Year ${item.year}`),
      datasets:[
        {
          label:'Cumulative cost',
          data: results.yearlyProjection.map(item => item.cumulativeCost),
          backgroundColor: cssColorToRgba(secondary, 0.85),
          borderRadius:6,
          borderWidth:0,
        },
        {
          label:'Cumulative benefit',
          data: results.yearlyProjection.map(item => item.cumulativeBenefit),
          backgroundColor: cssColorToRgba(success, 0.85),
          borderRadius:6,
          borderWidth:0,
        },
      ],
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      animation:{ duration:400 },
      scales:{
  y:{
    beginAtZero:true,
    grid:{ color:gridColor },
    ticks:{
      color:textColor,
      callback: value => new Intl.NumberFormat('en-US', {
        notation:'compact',
        maximumFractionDigits:1
      }).format(value),
    },
    title:{
      display:true,
      text:'Cumulative amount (FCFA)',
      color:textColor,
      font:{
        size:12,
        weight:'600'
      },
      padding:{
        bottom:8
      }
    },
  },
  x:{
    grid:{ display:false },
    ticks:{ color:textColor },
    title:{
      display:true,
      text:'Projection year',
      color:textColor,
      font:{
        size:12,
        weight:'600'
      },
      padding:{
        top:8
      }
    },
  },
},
      plugins:{
        legend:{
          display:true,
          position:'bottom',
          labels:{ color:textColor, boxWidth:12 },
        },
        tooltip:{
          callbacks:{
            label: ctx => formatFcfa(ctx.raw),
          },
        },
      },
    },
  });
}

function updateScenarioResults(){
  const results = computeScenario(scenarioState);

  const storageVal = document.getElementById('scenarioStorageVal');
  const sensorsVal = document.getElementById('scenarioSensorsVal');
  if(storageVal) storageVal.textContent = `${scenarioState.storageM2} m²`;
  if(sensorsVal) sensorsVal.textContent = String(scenarioState.sensors);

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if(el) el.textContent = text;
  };

  const setResultClass = (id, addClass, removeClass) => {
    const el = document.getElementById(id);
    if(!el) return;
    if(removeClass) el.classList.remove(removeClass);
    if(addClass) el.classList.add(addClass);
  };

  let breakEvenText;
  if(results.breakEvenMonths === null){
    breakEvenText = 'No break-even';
  } else if(results.breakEvenMonths === 0){
    breakEvenText = 'Immediate';
  } else {
    breakEvenText = `${results.breakEvenMonths} months (${(results.breakEvenMonths / 12).toFixed(1)} years)`;
  }

  let decisionText;
  if(results.annualNetBenefit <= 0){
    decisionText = 'Not financially viable';
  } else if(results.profitableWithinHorizon){
    decisionText = 'Profitable within 5 years';
  } else if(results.breakEvenMonths !== null){
    decisionText = 'Break-even after 5 years';
  } else {
    decisionText = 'No break-even';
  }

  setText('resultInvestment', formatFcfa(results.investmentCost));
  setText('resultCapacity', formatTonnes(results.additionalCapacity));
  setText('resultUsedCapacity', formatTonnes(results.usedAdditionalCapacity));
  setText('resultLossReduction', `${results.lossReduction.toFixed(1)}%`);
  setText('resultOperatingCost', formatFcfa(results.annualOperatingCost));
  setText('resultAnnualBenefit', formatFcfa(results.annualGrossBenefit));
  setText('resultAnnualNetBenefit', formatFcfa(results.annualNetBenefit));
  setText('resultPayback', breakEvenText);
  setText('resultFiveYearNet', formatFcfa(results.fiveYearNetGain));
  setText('resultDecision', decisionText);

  if(results.annualNetBenefit > 0){
    setResultClass('resultAnnualNetBenefit', 'scenario-highlight', 'text-danger');
  } else {
    setResultClass('resultAnnualNetBenefit', 'text-danger', 'scenario-highlight');
  }

  if(results.fiveYearNetGain >= 0){
    setResultClass('resultFiveYearNet', 'scenario-highlight', 'text-danger');
  } else {
    setResultClass('resultFiveYearNet', 'text-danger', 'scenario-highlight');
  }

  const decisionEl = document.getElementById('resultDecision');
  if(decisionEl){
    decisionEl.classList.remove('scenario-highlight', 'text-danger');
    if(results.profitableWithinHorizon){
      decisionEl.classList.add('scenario-highlight');
    } else if(results.annualNetBenefit <= 0 || results.breakEvenMonths === null){
      decisionEl.classList.add('text-danger');
    }
  }

  if(scenarioChart){
    scenarioChart.data.labels = results.yearlyProjection.map(item => `Year ${item.year}`);
    scenarioChart.data.datasets[0].data = results.yearlyProjection.map(item => item.cumulativeCost);
    scenarioChart.data.datasets[1].data = results.yearlyProjection.map(item => item.cumulativeBenefit);
    scenarioChart.update('none');
    updateScenarioChartTheme();
  }
}

function applyScenarioInputs(){
  const storageEl = document.getElementById('scenarioStorage');
  const sensorsEl = document.getElementById('scenarioSensors');
  const coolingEl = document.getElementById('scenarioCooling');
  const solarEl = document.getElementById('scenarioSolar');

  scenarioState.storageM2 = parseInt(storageEl?.value || '0', 10);
  scenarioState.sensors = parseInt(sensorsEl?.value || '0', 10);
  scenarioState.cooling = !!coolingEl?.checked;
  scenarioState.solar = !!solarEl?.checked;

  document.querySelectorAll('.scenario-preset-btn').forEach(btn => btn.classList.remove('active'));
  updateScenarioResults();
}

function applyScenarioPreset(presetKey){
  const preset = SCENARIO_PRESETS[presetKey];
  if(!preset) return;

  Object.assign(scenarioState, preset);

  const storageEl = document.getElementById('scenarioStorage');
  const sensorsEl = document.getElementById('scenarioSensors');
  const coolingEl = document.getElementById('scenarioCooling');
  const solarEl = document.getElementById('scenarioSolar');

  if(storageEl) storageEl.value = preset.storageM2;
  if(sensorsEl) sensorsEl.value = preset.sensors;
  if(coolingEl) coolingEl.checked = preset.cooling;
  if(solarEl) solarEl.checked = preset.solar;

  document.querySelectorAll('.scenario-preset-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === presetKey);
  });

  updateScenarioResults();
}

function exportScenarioSummary(){
  const results = computeScenario(scenarioState);

  let breakEvenText;
  if(results.breakEvenMonths === null){
    breakEvenText = 'No break-even';
  } else if(results.breakEvenMonths === 0){
    breakEvenText = 'Immediate';
  } else {
    breakEvenText = `${results.breakEvenMonths} months (${(results.breakEvenMonths / 12).toFixed(1)} years)`;
  }

  let decisionText;
  if(results.annualNetBenefit <= 0){
    decisionText = 'Not financially viable';
  } else if(results.profitableWithinHorizon){
    decisionText = 'Profitable within 5 years';
  } else if(results.breakEvenMonths !== null){
    decisionText = 'Break-even after 5 years';
  } else {
    decisionText = 'No break-even';
  }

  showToast(
    `Summary — Investment: ${formatFcfa(results.investmentCost)} · Operating cost: ${formatFcfa(results.annualOperatingCost)} · Net benefit: ${formatFcfa(results.annualNetBenefit)} · Break-even: ${breakEvenText} · 5-year net: ${formatFcfa(results.fiveYearNetGain)} · Outlook: ${decisionText}`,
    5500
  );
}

function renderScenarioPage(){
  destroyScenarioChart();
  const other = document.getElementById('otherPage');
  other.innerHTML = `
    <div class="scenario-presets">
      <button type="button" class="scenario-preset-btn active" data-preset="small">Small expansion</button>
      <button type="button" class="scenario-preset-btn" data-preset="full">Full upgrade</button>
      <button type="button" class="scenario-preset-btn" data-preset="solar">Solar power only</button>
    </div>
    <div class="scenario-grid">
      <div class="card scenario-card">
        <div class="section-title"><i data-lucide="sliders-horizontal" class="section-icon"></i>Hypothesis</div>
        <div class="scenario-control">
          <div class="scenario-control-head">
            <label for="scenarioStorage">Additional storage capacity</label>
            <span class="scenario-value" id="scenarioStorageVal">${scenarioState.storageM2} m²</span>
          </div>
          <input type="range" id="scenarioStorage" class="scenario-slider" min="0" max="200" step="10" value="${scenarioState.storageM2}">
        </div>
        <div class="scenario-control">
          <div class="scenario-control-head">
            <label for="scenarioSensors">Additional sensors</label>
            <span class="scenario-value" id="scenarioSensorsVal">${scenarioState.sensors}</span>
          </div>
          <input type="range" id="scenarioSensors" class="scenario-slider" min="0" max="50" step="1" value="${scenarioState.sensors}">
        </div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Cooling upgrade (refrigeration)</span>
            <span class="setting-hint">Reduces post-harvest losses by 30% (relative).</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="scenarioCooling" ${scenarioState.cooling ? 'checked' : ''}>
            <span class="switch-slider"></span>
          </label>
        </div>
                <div class="setting-row">
          <div class="setting-label">
            <span>Solar power installation</span>
            <span class="setting-hint">Saves ~80% of the annual electricity bill.</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="scenarioSolar" ${scenarioState.solar ? 'checked' : ''}>
            <span class="switch-slider"></span>
          </label>
        </div>

        <div class="scenario-assumptions">
          <div class="scenario-assumptions-title">
            Data assumptions
          </div>

          <div class="scenario-assumptions-grid">
            <span>Storage cost per m²</span>
            <b>${formatFcfa(SCENARIO_CONSTANTS.COST_PER_M2)}</b>

            <span>Sensor cost</span>
            <b>${formatFcfa(SCENARIO_CONSTANTS.COST_PER_SENSOR)}</b>

            <span>Mango reference value</span>
            <b>${formatFcfa(SCENARIO_CONSTANTS.PRICE_PER_TONNE)} / t</b>

            <span>Baseline loss rate</span>
            <b>${SCENARIO_CONSTANTS.BASE_LOSS_PCT}%</b>

            <span>Unmet storage demand</span>
            <b>${SCENARIO_CONSTANTS.UNMET_STORAGE_DEMAND_TONNES} t / year</b>

            <span>Analysis period</span>
            <b>${SCENARIO_CONSTANTS.PROJECTION_YEARS} years</b>
          </div>

          <p class="scenario-assumptions-note">
            Annual net benefit equals gross benefit minus operating cost.
            Break-even is calculated from the initial investment and annual
            net benefit.
          </p>

          <p class="scenario-assumptions-source">
            Basis: provisional demonstration assumptions. Validation with
            operational farm data is still required.
          </p>
        </div>
      </div>

      <div class="card scenario-card">
        <div class="section-title"><i data-lucide="trending-up" class="section-icon"></i>Results</div>
        <div class="scenario-result-row">
          <span>Initial investment</span>
          <b id="resultInvestment">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Additional capacity</span>
          <b id="resultCapacity">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Expected capacity used</span>
          <b id="resultUsedCapacity">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Estimated loss reduction</span>
          <b id="resultLossReduction">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Annual operating cost</span>
          <b id="resultOperatingCost">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Annual gross benefit</span>
          <b id="resultAnnualBenefit">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Annual net benefit</span>
          <b id="resultAnnualNetBenefit">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Break-even point</span>
          <b id="resultPayback">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Net gain after 5 years</span>
          <b id="resultFiveYearNet">—</b>
        </div>
        <div class="scenario-result-row">
          <span>Financial outlook</span>
          <b id="resultDecision">—</b>
        </div>
        <p class="setting-hint">
  Results are calculated from the assumptions shown in the Hypothesis panel.
</p>
<p class="setting-hint">
  Chart values are cumulative. M represents million FCFA.
</p>
<div class="scenario-chart-wrap">
          <canvas id="scenarioChart"></canvas>
        </div>
        <button type="button" class="btn-secondary scenario-export-btn" id="scenarioExportBtn">
          <i data-lucide="download" class="section-icon"></i>Export summary
        </button>
      </div>
    </div>
  `;

  document.getElementById('scenarioStorage')?.addEventListener('input', applyScenarioInputs);
  document.getElementById('scenarioSensors')?.addEventListener('input', applyScenarioInputs);
  document.getElementById('scenarioCooling')?.addEventListener('change', () => {
    document.querySelectorAll('.scenario-preset-btn').forEach(btn => btn.classList.remove('active'));
    applyScenarioInputs();
  });
  document.getElementById('scenarioSolar')?.addEventListener('change', () => {
    document.querySelectorAll('.scenario-preset-btn').forEach(btn => btn.classList.remove('active'));
    applyScenarioInputs();
  });
  document.querySelectorAll('.scenario-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => applyScenarioPreset(btn.dataset.preset));
  });
  document.getElementById('scenarioExportBtn')?.addEventListener('click', exportScenarioSummary);

  refreshLucideIcons();
  initScenarioChart();
  updateScenarioResults();
}

function renderSettingsPage(){
  const other = document.getElementById('otherPage');
  other.innerHTML = `
    <div class="settings-grid">
      <div class="card settings-card">
        <div class="section-title">Profile</div>
        <div class="profile-summary">
          <div class="profile-avatar">u</div>
          <div class="profile-info">
            <div class="profile-name">User name</div>
            <div class="profile-role">Storage Manager</div>
            <div class="profile-email">user.email@cropcore.io</div>
          </div>
        </div>
        <button class="btn-secondary" id="editProfileBtn">Edit Profile</button>
      </div>
      <div class="card settings-card">
        <div class="section-title">Appearance</div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Theme</span>
            <span class="setting-hint">Switch between light and dark mode.</span>
          </div>
          <label class="toggle-switch">
            <input id="themeToggle" type="checkbox">
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Language</span>
            <span class="setting-hint">Select your preferred language.</span>
          </div>
          <select class="select-field" id="languageSelect" aria-label="Language">
            <option value="en">English</option>
          </select>
        </div>
      </div>
    </div>
    <div class="settings-grid">
      <div class="card settings-card">
        <div class="section-title">Notifications</div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Temperature alerts</span>
            <span class="setting-hint">Receive critical temperature warnings.</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" checked>
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Humidity alerts</span>
            <span class="setting-hint">Receive critical humidity warnings.</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" checked>
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Email notifications</span>
            <span class="setting-hint">Receive alerts by email.</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" checked>
            <span class="switch-slider"></span>
          </label>
        </div>
      </div>
      <div class="card settings-card">
        <div class="section-title">Account</div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Security</span>
            <span class="setting-hint">Update login and password settings.</span>
          </div>
          <button class="settings-action" id="changePasswordBtn">Change password</button>
        </div>
        <div class="setting-row">
          <div class="setting-label">
            <span>Logout</span>
            <span class="setting-hint">Sign out of CropCore.</span>
          </div>
          <button class="settings-action" id="settingsLogoutBtn">Logout</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('editProfileBtn')?.addEventListener('click', () => showToast('Edit profile — coming soon'));
  document.getElementById('changePasswordBtn')?.addEventListener('click', () => showToast('Change password — coming soon'));
  document.getElementById('settingsLogoutBtn')?.addEventListener('click', () => showToast('You have been logged out'));
  const themeToggle = document.getElementById('themeToggle');
  if(themeToggle){
    themeToggle.checked = document.body.classList.contains('dark-mode');
    themeToggle.addEventListener('change', toggleTheme);
  }
  refreshLucideIcons();
}

function matchesBatch(b, query){
  return b.id.toLowerCase().includes(query) ||
    b.product.toLowerCase().includes(query) ||
    b.temp.toLowerCase().includes(query) ||
    b.hum.toLowerCase().includes(query) ||
    b.fifo.toLowerCase().includes(query) ||
    b.updated.toLowerCase().includes(query);
}

function filterBatches(query){
  if(!query) return batches;
  return batches.filter(b=>matchesBatch(b, query));
}

function getOverviewBatches(query){
  const filtered = filterBatches(query);
  return query ? filtered : filtered.slice(0, 5);
}

function renderBatchesPage(){
  const other = document.getElementById('otherPage');
  const filtered = filterBatches(activeQuery);
  let rows = filtered.map(b=>`
    <tr class="batch-row ${b.ok?'':'risk'}" onclick="openBatchModal('${b.id}')">
      <td><b>${b.id}</b></td>
      <td><span class="row-icon"><i data-lucide="${b.icon}"></i></span>${b.product}</td>
      <td>${b.qty}</td>
      <td>${b.temp}</td>
      <td>${b.hum}</td>
      <td><span class="pill ${b.ok?'ok':'warn'}"><i data-lucide="${b.ok ? 'check-circle' : 'alert-circle'}" class="pill-icon"></i>${b.ok ? 'Compliant' : 'At Risk'}</span></td>
      <td>${b.updated}</td>
    </tr>`).join('');
  if(!rows){
    rows = `
      <tr><td colspan="7" class="no-results">No matching batches found.</td></tr>`;
  }
  other.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3><i data-lucide="package" class="section-icon"></i> All Stored Batches (${filtered.length})</h3>
      </div>
      <div class="table-wrap">
      <table>
        <thead><tr><th>Batch ID</th><th>Product</th><th>Quantity</th><th>Temperature</th><th>Humidity</th><th>FIFO Status</th><th>Last Updated</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      </div>
    </div>`;

  refreshLucideIcons();
}

// ---------------- RENDER STAT CARDS ----------------
const statRow = document.getElementById('statRow');
stats.forEach(s=>{
  const d = document.createElement('div');
  d.className = 'stat-card' + (s.clickable ? ' stat-card--clickable' : '');
  d.innerHTML = `
    <div class="stat-icon" style="background:${s.bg};color:${s.color}"><i data-lucide="${s.icon}"></i></div>
    <div>
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-sub ${s.subClass}">${s.sub}</div>
    </div>`;
  if(s.clickable){
    d.onclick = () => openAlertModal();
  }
  statRow.appendChild(d);
});

// ---------------- RENDER BATCH TABLE (overview) ----------------
const tbody = document.getElementById('batchTableBody');
const overviewSearch = document.getElementById('overviewSearch');

function renderOverviewBatchRows(data){
  tbody.innerHTML = data.length ? data.map(b=>`
    <tr class="batch-row ${b.ok?'':'risk'}" onclick="openBatchModal('${b.id}')">
      <td><b>${b.id}</b></td>
      <td><span class="row-icon"><i data-lucide="${b.icon}"></i></span>${b.product}</td>
      <td>${b.qty}</td>
      <td>${b.temp}</td>
      <td>${b.hum}</td>
      <td><span class="pill ${b.ok?'ok':'warn'}"><i data-lucide="${b.ok ? 'check-circle' : 'alert-circle'}" class="pill-icon"></i>${b.ok ? 'Compliant' : 'At Risk'}</span></td>
      <td>${b.updated}</td>
    </tr>`).join('') : `
    <tr><td colspan="7" class="no-results">No matching batches found.</td></tr>`;
  refreshLucideIcons();
}

function renderSearchDropdown(query){
  const items = query ? filterBatches(query) : [];
  const html = query ? (items.length ? items.map(b => `
      <button class="search-result-item" type="button" onclick="handleSearchResultClick('${b.id}')">
        <span class="search-result-title"><strong>${b.id}</strong> · ${b.product}</span>
        <span class="search-result-meta">${b.temp} · ${b.hum}</span>
      </button>`).join('') : '<div class="search-empty">No results found</div>') : '';
  searchDropdown.innerHTML = html;
  searchDropdown.classList.toggle('active', !!query);
}

function handleSearchResultClick(id){
  setPage('batches');
  closeSearchDropdown();
  openBatchModal(id);
}

function updateSearchResults(query){
  activeQuery = query;
  overviewSearch.value = query;
  renderOverviewBatchRows(getOverviewBatches(query));
  if(document.getElementById('otherPage') && !document.getElementById('otherPage').classList.contains('is-hidden')){
    renderBatchesPage();
  }
  renderSearchDropdown(query);
}

renderOverviewBatchRows(getOverviewBatches(''));

overviewSearch?.addEventListener('input', e=>{
  const query = e.target.value.trim().toLowerCase();
  updateSearchResults(query);
});

function toggleSearchVisibility(pageId){
  const shouldHide = pageId !== 'overview' && pageId !== 'batches' && pageId !== 'scenario';
  document.querySelector('.topbar-search')?.classList.toggle('is-hidden', shouldHide);
  closeSearchDropdown();
}

function closeSearchDropdown(){
  searchDropdown.classList.remove('active');
  searchDropdown.innerHTML = '';
}

const searchDropdown = document.getElementById('searchDropdown');

document.addEventListener('click', e => {
  const searchBar = document.querySelector('.topbar-search');
  if (searchBar && !searchBar.contains(e.target)) {
    closeSearchDropdown();
  }
});

// ---------------- RENDER SENSORS ----------------
const sensorList = document.getElementById('sensorList');
sensors.forEach(s=>{
  const d = document.createElement('div');
  d.className='sensor-row';
  d.innerHTML = `
    <div class="sensor-left">
      <div class="sensor-ic" style="background:${s.bg}"><i data-lucide="${s.icon}"></i></div>
      <div>
        <div>${s.name}</div>
        <div class="sensor-status ${s.ok ? 'sensor-status--ok' : 'sensor-status--bad'}"><span class="dot ${s.ok ? 'dot--success' : 'dot--danger'}"></span>${s.status}</div>
      </div>
    </div>
    <div class="sensor-value">${s.value}</div>`;
  sensorList.appendChild(d);
});
refreshLucideIcons();

// ---------------- MODALS ----------------
function openAlertModal(){ document.getElementById('alertOverlay').classList.add('show'); }
function closeModal(id){
  document.getElementById(id).classList.remove('show');
}
function closeAllModals(){
  document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
}
function openBatchModal(id){
  const b = batches.find(x=>x.id===id);
  const el = document.getElementById('batchModalContent');
  el.innerHTML = `
    <h2 id="batchModalTitle"><span class="row-icon"><i data-lucide="${b.icon}"></i></span>${b.id} — ${b.product}</h2>
    <p>Stored batch details</p>
    <div class="modal-row"><span>Quantity</span><b>${b.qty}</b></div>
    <div class="modal-row"><span>Temperature</span><b class="${b.ok ? '' : 'text-danger'}">${b.temp}</b></div>
    <div class="modal-row"><span>Humidity</span><b>${b.hum}</b></div>
    <div class="modal-row"><span>FIFO Status</span><b class="${b.ok ? 'text-success' : 'text-danger'}">${b.fifo}</b></div>
    <div class="modal-row"><span>Capacity occupied</span><b>${b.capacity}</b></div>
    <div class="modal-row"><span>Last Updated</span><b>${b.updated}</b></div>
    <div class="modal-row"><span>Note</span><b>${b.reason}</b></div>
    <button class="modal-close" onclick="closeModal('batchOverlay')">Close</button>`;
  document.getElementById('batchOverlay').classList.add('show');
  refreshLucideIcons();
}
document.querySelectorAll('.overlay').forEach(o=>{
  o.addEventListener('click', e=>{ if(e.target===o) o.classList.remove('show'); });
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') closeAllModals();
});

const sidebar = document.querySelector('.sidebar');
const sidebarBackdrop = document.querySelector('.sidebar-backdrop');
const menuToggle = document.querySelector('.menu-toggle');
const sidebarClose = document.querySelector('.sidebar-close');

function openSidebar(){
  sidebar.classList.add('active');
  sidebarBackdrop.classList.add('active');
  document.body.classList.add('no-scroll');
}
function closeSidebar(){
  sidebar.classList.remove('active');
  sidebarBackdrop.classList.remove('active');
  document.body.classList.remove('no-scroll');
}

menuToggle?.addEventListener('click', openSidebar);
sidebarClose?.addEventListener('click', closeSidebar);
sidebarBackdrop?.addEventListener('click', closeSidebar);

document.getElementById('notifyBtn')?.addEventListener('click', () => {
  showToast('Batch BT003 — High temperature detected!');
});
document.getElementById('sidebarLogoutBtn')?.addEventListener('click', () => {
  showToast('You have been logged out');
});

// ---------------- CHARTS ----------------
Chart.defaults.font.family = 'Inter, "Segoe UI", Arial, sans-serif';
Chart.defaults.font.size = 12;

const ANIM_DURATION = 1400;
const ANIM_EASING = 'easeOutQuart';

function animateCounter(el, endValue, duration, decimals, suffix){
  const start = performance.now();
  function tick(now){
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 4);
    const current = endValue * eased;
    el.textContent = current.toFixed(decimals) + suffix;
    if(p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function initCharts(){
  const avgTemp = parseFloat(computeAvgTemp());
  const avgHum = computeAvgHum();
  const gridColor = getCssVar('--panel-border');
  const fillColor = getGaugeColorForPct(STORAGE_PCT);
  const secondary = getCssVar('--secondary');
  const primary = getCssVar('--primary');
  const success = getCssVar('--success');
  const textColor = getCssVar('--text');

  Chart.defaults.color = textColor;

  gaugeChart = new Chart(document.getElementById('gaugeChart'), {
    type:'doughnut',
    data:{ datasets:[{ data:[0,100], backgroundColor:[fillColor, gridColor], borderWidth:0, cutout:'78%' }] },
    options:{
      responsive:true, maintainAspectRatio:false, rotation:-90, circumference:180,
      animation:{ duration:ANIM_DURATION, easing:ANIM_EASING },
      plugins:{legend:{display:false}, tooltip:{enabled:false}}
    }
  });

  const gaugePctEl = document.querySelector('.gauge-pct');
  requestAnimationFrame(()=>{
    gaugeChart.data.datasets[0].data = [STORAGE_PCT, 100 - STORAGE_PCT];
    gaugeChart.data.datasets[0].backgroundColor = [getGaugeColorForPct(STORAGE_PCT), getCssVar('--panel-border')];
    gaugeChart.update();
    animateCounter(gaugePctEl, STORAGE_PCT, ANIM_DURATION, 0, '%');
  });

  const hours = ['10:00','14:00','18:00','22:00','02:00','06:00','10:00'];
  const tempTarget = [19.5, 19, 18.2, 17.5, 17, 17.3, avgTemp];
  const tempTargetLine = [20, 20, 20, 20, 20, 20, 20];
  const humTarget = [54, 53, 55, 58, 56, 53, avgHum];
  const humTargetLine = [52, 52, 52, 52, 52, 52, 52];

  tempChart = new Chart(document.getElementById('tempChart'), {
    type:'line',
    data:{ labels:hours, datasets:[
      { label:'Temperature (°C)', data:hours.map(()=>0), borderColor:secondary, backgroundColor:cssColorToRgba(secondary, 0.18), fill:true, tension:.35, pointRadius:0, borderWidth:2 },
      { label:'Target (15-20°C)', data:hours.map(()=>0), borderColor:success, borderDash:[4,4], pointRadius:0, borderWidth:1.5 },
    ]},
    options:{ responsive:true, maintainAspectRatio:false,
      animation:{ duration:ANIM_DURATION, easing:ANIM_EASING },
      scales:{ y:{min:10,max:25, grid:{color:gridColor}, ticks:{color:textColor}}, x:{grid:{display:false}, ticks:{color:textColor, maxRotation:45, autoSkip:true}} },
      plugins:{ legend:{ position:'bottom', labels:{boxWidth:10, font:{size:12}, color:textColor} } } }
  });

  humChart = new Chart(document.getElementById('humChart'), {
    type:'line',
    data:{ labels:hours, datasets:[
      { label:'Humidity (%)', data:hours.map(()=>0), borderColor:primary, backgroundColor:cssColorToRgba(primary, 0.18), fill:true, tension:.35, pointRadius:0, borderWidth:2 },
      { label:'Target (50-55%)', data:hours.map(()=>0), borderColor:success, borderDash:[4,4], pointRadius:0, borderWidth:1.5 },
    ]},
    options:{ responsive:true, maintainAspectRatio:false,
      animation:{ duration:ANIM_DURATION, easing:ANIM_EASING },
      scales:{ y:{min:0,max:100, grid:{color:gridColor}, ticks:{color:textColor}}, x:{grid:{display:false}, ticks:{color:textColor, maxRotation:45, autoSkip:true}} },
      plugins:{ legend:{ position:'bottom', labels:{boxWidth:10, font:{size:12}, color:textColor} } } }
  });

  requestAnimationFrame(()=>{
    tempChart.data.datasets[0].data = tempTarget;
    tempChart.data.datasets[1].data = tempTargetLine;
    tempChart.update();
    humChart.data.datasets[0].data = humTarget;
    humChart.data.datasets[1].data = humTargetLine;
    humChart.update();
    updateChartTheme();
  });
}

function onReady(fn){
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', fn);
  } else {
    fn();
  }
}

onReady(() => {
  initTheme();
  initTopbarClock();
  initCharts();
});
