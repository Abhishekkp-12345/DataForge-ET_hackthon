/* ============================================================
   geo-intel.js — Dynamic Geospatial Crime Intelligence Map
   ============================================================ */

let map, markerClusterGroup, heatLayer;
let currentIncidents = [];
let mapMode = 'cluster'; // 'cluster' or 'heat'
let geoTimelineInterval = null;

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#f59e0b',
  low:      '#3b82f6'
};

window.initGeoMap = async function() {
  // Init Leaflet map centred on India
  map = L.map('crime-map', {
    center: [22.5, 82.0],
    zoom: 5,
    zoomControl: true,
    attributionControl: false
  });

  // Dark tile layer
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap, © CARTO'
  }).addTo(map);

  L.control.attribution({ position: 'bottomright', prefix: '' })
    .addAttribution('<span style="font-size:10px;color:#475569">© OSM © CARTO | DRISHTI Platform</span>')
    .addTo(map);

  // Init plugins
  markerClusterGroup = L.markerClusterGroup({
    iconCreateFunction: function(cluster) {
      const childCount = cluster.getChildCount();
      let c = ' marker-cluster-';
      if (childCount < 10) {
        c += 'small';
      } else if (childCount < 50) {
        c += 'medium';
      } else {
        c += 'large';
      }
      return new L.DivIcon({ html: `<div><span>${childCount}</span></div>`, className: 'marker-cluster' + c, iconSize: new L.Point(40, 40) });
    }
  });

  // Start by loading data
  await fetchGeoData();
  await fetchHotspots();
};

window.fetchGeoData = async function() {
  try {
    const token = localStorage.getItem('drishti_token');
    const crimeType = document.getElementById('geo-crime-type').value;
    const severity = document.getElementById('geo-severity').value;
    const district = document.getElementById('geo-district').value;
    const timeRange = document.getElementById('geo-time-range').value;
    const search = document.getElementById('geo-search').value;

    let url = `${API_URL}/geo/incidents?limit=1000`;
    if (crimeType) url += `&crimeType=${crimeType}`;
    if (severity) url += `&severity=${severity}`;
    if (district) url += `&district=${district}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    
    // timeRange calc
    if (timeRange) {
      const days = parseInt(timeRange.replace('d',''));
      const d = new Date();
      d.setDate(d.getDate() - days);
      url += `&startDate=${d.toISOString()}`;
    }

    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const data = await res.json();
    if (data.success) {
      currentIncidents = data.data;
      renderMapData();
    }
  } catch (err) {
    console.error('Geo fetch failed:', err);
    showToast('Failed to load geo incidents', 'error');
  }
};

window.fetchHotspots = async function() {
  try {
    const token = localStorage.getItem('drishti_token');
    const res = await fetch(`${API_URL}/geo/hotspots`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      const list = document.getElementById('hotspot-list');
      list.innerHTML = '';
      data.data.forEach(h => {
        const item = document.createElement('div');
        item.className = 'hotspot-item';
        item.innerHTML = `
          <div class="hotspot-rank">${h.rank}</div>
          <div style="flex:1">
            <div class="hotspot-name">${h.name}</div>
            <div class="hotspot-bar-bg"><div class="hotspot-bar" style="width:${h.pct}%"></div></div>
          </div>
          <div class="hotspot-count">${h.count}</div>
        `;
        list.appendChild(item);
      });
    }
  } catch(e) {
    console.error('Hotspot fetch failed', e);
  }
};

function renderMapData(incidentsToRender = currentIncidents) {
  // Clear map layers
  if (map.hasLayer(markerClusterGroup)) map.removeLayer(markerClusterGroup);
  if (heatLayer && map.hasLayer(heatLayer)) map.removeLayer(heatLayer);
  
  markerClusterGroup.clearLayers();

  const heatData = [];

  incidentsToRender.forEach(inc => {
    if(!inc.location || !inc.location.coordinates) return;
    const [lng, lat] = inc.location.coordinates;
    const color = SEVERITY_COLORS[inc.severity] || '#3b82f6';
    
    // For heatmap
    const intensity = inc.severity === 'critical' ? 1.0 : (inc.severity === 'high' ? 0.8 : (inc.severity === 'medium' ? 0.5 : 0.3));
    heatData.push([lat, lng, intensity]);

    // For cluster
    const circle = L.circleMarker([lat, lng], {
      radius: 10,
      fillColor: color,
      color: '#000',
      weight: 1,
      opacity: 1,
      fillOpacity: 0.8
    });

    circle.on('click', () => {
      openIncidentModal(inc);
    });

    markerClusterGroup.addLayer(circle);
  });

  heatLayer = L.heatLayer(heatData, { radius: 25, blur: 15, maxZoom: 10 });

  if (mapMode === 'cluster') {
    map.addLayer(markerClusterGroup);
  } else {
    map.addLayer(heatLayer);
  }
}

window.toggleMapMode = function(mode) {
  mapMode = mode;
  document.getElementById('btn-cluster').classList.toggle('active', mode === 'cluster');
  document.getElementById('btn-heat').classList.toggle('active', mode === 'heat');
  renderMapData();
};

window.playTimeline = function() {
  if (geoTimelineInterval) {
    clearInterval(geoTimelineInterval);
    geoTimelineInterval = null;
    document.getElementById('timeline-play').innerHTML = '▶ Play Timeline';
    renderMapData(currentIncidents);
    document.getElementById('timeline-date-display').innerText = '';
    return;
  }

  // Sort incidents by date
  const sorted = [...currentIncidents].sort((a,b) => new Date(a.reportedAt) - new Date(b.reportedAt));
  if(sorted.length === 0) return showToast('No incidents to play', 'warning');

  let currentIndex = 0;
  document.getElementById('timeline-play').innerHTML = '⏸ Pause';
  
  // Clear map initially
  if (map.hasLayer(markerClusterGroup)) map.removeLayer(markerClusterGroup);
  if (heatLayer && map.hasLayer(heatLayer)) map.removeLayer(heatLayer);
  markerClusterGroup.clearLayers();

  const playedIncidents = [];

  geoTimelineInterval = setInterval(() => {
    if(currentIndex >= sorted.length) {
      clearInterval(geoTimelineInterval);
      geoTimelineInterval = null;
      document.getElementById('timeline-play').innerHTML = '▶ Play Timeline';
      showToast('Timeline playback complete', 'info');
      return;
    }

    const batchSize = Math.max(1, Math.floor(sorted.length / 20)); // play in 20 steps
    for(let i=0; i<batchSize && currentIndex < sorted.length; i++) {
      playedIncidents.push(sorted[currentIndex]);
      document.getElementById('timeline-date-display').innerText = new Date(sorted[currentIndex].reportedAt).toLocaleDateString();
      currentIndex++;
    }

    renderMapData(playedIncidents);
  }, 500); // half second steps
};


window.openIncidentModal = function(inc) {
  document.getElementById('inc-case-id').innerText = inc.caseId || 'N/A';
  document.getElementById('inc-title').innerText = inc.title || 'Unknown Incident';
  
  const typeEl = document.getElementById('inc-type');
  typeEl.innerText = inc.crimeType || 'N/A';
  
  const sevEl = document.getElementById('inc-severity');
  sevEl.innerText = inc.severity || 'N/A';
  sevEl.style.color = SEVERITY_COLORS[inc.severity] || 'white';
  
  document.getElementById('inc-location').innerText = `${inc.city || ''}, ${inc.district || 'Unknown'}`;
  document.getElementById('inc-date').innerText = new Date(inc.reportedAt).toLocaleString();

  window.currentIncidentCaseId = inc.caseId; // For linking

  document.getElementById('incident-details-modal').classList.remove('hidden');
};

window.closeIncidentModal = function() {
  document.getElementById('incident-details-modal').classList.add('hidden');
};

window.openCaseFromIncident = function() {
  closeIncidentModal();
  if (window.switchTab) {
    window.switchTab('cases');
  }
};

window.exportGeoReport = function(format) {
  if (currentIncidents.length === 0) return showToast('No data to export', 'warning');
  
  const token = localStorage.getItem('drishti_token');
  const crimeType = document.getElementById('geo-crime-type').value;
  const severity = document.getElementById('geo-severity').value;
  const district = document.getElementById('geo-district').value;
  
  let url = `${API_URL}/geo/export/${format}?`;
  if(crimeType) url += `&crimeType=${crimeType}`;
  if(severity) url += `&severity=${severity}`;
  if(district) url += `&district=${district}`;

  fetch(url, { headers: { 'Authorization': `Bearer ${token}` } })
    .then(res => {
      if(!res.ok) throw new Error('Export failed');
      return res.blob();
    })
    .then(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `DRISHTI_Geo_Report.${format}`;
      a.click();
      showToast(`Exported ${format.toUpperCase()} successfully`, 'success');
    })
    .catch(err => {
      console.error(err);
      showToast('Export failed', 'error');
    });
};
