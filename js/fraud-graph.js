/* ============================================================
   fraud-graph.js — D3.js Fraud Network Graph Intelligence
   ============================================================ */

const NODE_COLORS = {
  scammer: '#ef4444',
  mule:    '#f59e0b',
  victim:  '#3b82f6',
  account: '#10b981',
  phone:   '#7c3aed'
};

const NODE_SIZES = {
  scammer: 18,
  mule:    14,
  victim:  10,
  account: 12,
  phone:   10
};

let graphData = { nodes: [], links: [] };
let simulation, svg, nodeElements, linkElements;
let timelineInterval = null;
let currentTimelineVal = 100;

window.initFraudGraph = async function() {
  await window.fetchGraphData();
};

window.fetchGraphData = async function() {
  try {
    const token = localStorage.getItem('drishti_token');
    
    // Get filter values
    const checkedTypes = [...document.querySelectorAll('.graph-filter:checked')].map(c => c.value);
    const minRisk = document.getElementById('risk-threshold').value;
    const timeRange = document.getElementById('time-filter').value;
    const community = document.getElementById('graph-community').value;
    
    let url = `${API_URL}/graph/network?types=${checkedTypes.join(',')}&riskThreshold=${minRisk}`;
    if (community) url += `&community=${community}`;
    
    if (timeRange) {
      const days = parseInt(timeRange.replace('d', ''));
      const d = new Date();
      d.setDate(d.getDate() - days);
      url += `&startDate=${d.toISOString()}`;
    }

    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
    const data = await res.json();
    
    if (data.success) {
      graphData = data.data;
      renderGraph(graphData);
      updateGraphStats(graphData);
      updateGraphFilter();
    }
  } catch (err) {
    console.error("Fraud Graph Fetch Error:", err);
    showToast('Failed to load fraud network.', 'error');
  }
};

function renderGraph(data) {
  const container = document.getElementById('fraud-graph-svg');
  container.innerHTML = '';
  const W = container.offsetWidth || 600;
  const H = 520;

  svg = d3.select(container).append('svg')
    .attr('width', '100%')
    .attr('height', H)
    .attr('viewBox', `0 0 ${W} ${H}`);

  // Defs: arrow markers
  const defs = svg.append('defs');
  ['scammer','mule','victim','account','phone'].forEach(type => {
    defs.append('marker')
      .attr('id', 'arrow-' + type)
      .attr('viewBox', '0 -4 10 8')
      .attr('refX', 22)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
        .attr('d', 'M0,-4L10,0L0,4')
        .attr('fill', NODE_COLORS[type])
        .attr('opacity', 0.6);
  });

  // Glow filter
  const filter = defs.append('filter').attr('id', 'glow');
  filter.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'coloredBlur');
  const feMerge = filter.append('feMerge');
  feMerge.append('feMergeNode').attr('in', 'coloredBlur');
  feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

  // Clone data for simulation
  const nodes = data.nodes.map(d => Object.assign({}, d));
  const links = data.links.map(d => Object.assign({}, d));

  // Force simulation
  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id).distance(80).strength(d => d.strength || 0.5))
    .force('charge', d3.forceManyBody().strength(-150))
    .force('center', d3.forceCenter(W / 2, H / 2))
    .force('collision', d3.forceCollide(30));

  // Links
  linkElements = svg.append('g').selectAll('line')
    .data(links).enter().append('line')
    .attr('class', 'graph-edge')
    .attr('stroke', d => {
      const source = typeof d.source === 'object' ? d.source : nodes.find(n => n.id === d.source);
      return source ? NODE_COLORS[source.type] + '55' : '#ffffff22';
    })
    .attr('stroke-width', d => (d.strength || 0.5) * 2)
    .attr('marker-end', d => {
      const target = typeof d.target === 'object' ? d.target : nodes.find(n => n.id === d.target);
      return target ? `url(#arrow-${target.type})` : '';
    });

  // Node groups
  nodeElements = svg.append('g').selectAll('g')
    .data(nodes).enter().append('g')
    .attr('class', 'graph-node')
    .style('cursor', 'pointer')
    .call(d3.drag()
      .on('start', dragStart)
      .on('drag', dragging)
      .on('end', dragEnd))
    .on('click', (event, d) => showNodeDetail(d));

  // Node circles
  nodeElements.append('circle')
    .attr('r', d => NODE_SIZES[d.type])
    .attr('fill', d => NODE_COLORS[d.type] + 'cc')
    .attr('stroke', d => NODE_COLORS[d.type])
    .attr('stroke-width', 2)
    .attr('filter', d => d.type === 'scammer' ? 'url(#glow)' : null);

  // Risk ring for high-risk nodes
  nodeElements.filter(d => d.risk > 80).append('circle')
    .attr('r', d => NODE_SIZES[d.type] + 5)
    .attr('fill', 'none')
    .attr('stroke', d => NODE_COLORS[d.type])
    .attr('stroke-width', 1)
    .attr('stroke-dasharray', '3,3')
    .attr('opacity', 0.5)
    .style('animation', 'spin 8s linear infinite');

  // Node labels
  nodeElements.append('text')
    .text(d => d.label.length > 14 ? d.label.slice(0,13)+'…' : d.label)
    .attr('dy', d => NODE_SIZES[d.type] + 14)
    .attr('text-anchor', 'middle')
    .attr('font-size', '10px')
    .attr('fill', '#94a3b8')
    .attr('font-family', 'Inter, sans-serif');

  // Type icon
  const icons = { scammer:'👤', mule:'💸', victim:'🧑', account:'🏦', phone:'📱' };
  nodeElements.append('text')
    .text(d => icons[d.type] || '⬡')
    .attr('dy', 4)
    .attr('text-anchor', 'middle')
    .attr('font-size', d => NODE_SIZES[d.type] * 0.9 + 'px');

  simulation.on('tick', () => {
    linkElements
      .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    nodeElements.attr('transform', d => `translate(${d.x},${d.y})`);
  });
}

function dragStart(event, d) {
  if (!event.active) simulation.alphaTarget(0.3).restart();
  d.fx = d.x; d.fy = d.y;
}
function dragging(event, d) { d.fx = event.x; d.fy = event.y; }
function dragEnd(event, d) {
  if (!event.active) simulation.alphaTarget(0);
  d.fx = null; d.fy = null;
}

window.showNodeDetail = async function(d) {
  document.getElementById('node-placeholder').classList.add('hidden');
  document.getElementById('node-detail-inner').classList.remove('hidden');

  const icons = { scammer:'🚨', mule:'💸', victim:'🧑', account:'🏦', phone:'📱' };
  const types = { scammer:'Scam Operator', mule:'Money Mule', victim:'Victim', account:'Bank Account', phone:'Phone Number' };

  document.getElementById('nd-avatar').textContent = icons[d.type] || '?';
  document.getElementById('nd-avatar').style.background = NODE_COLORS[d.type] + '44';
  document.getElementById('nd-name').textContent = d.label;
  document.getElementById('nd-type').textContent = types[d.type] || d.type;

  let props = '';
  if (d.risk > 0)         props += `<div><span style="color:var(--text-muted)">Risk Score:</span> <strong style="color:${d.risk>80?'var(--accent-red)':'var(--accent-amber)'}">${d.risk}/100</strong></div>`;
  if (d.communityId)      props += `<div><span style="color:var(--text-muted)">Community:</span> ${d.communityId}</div>`;
  if (d.location)         props += `<div><span style="color:var(--text-muted)">Location:</span> ${d.location}</div>`;
  if (d.transactions)     props += `<div><span style="color:var(--text-muted)">Transactions:</span> ${d.transactions}</div>`;
  if (d.loss)             props += `<div><span style="color:var(--text-muted)">Victim Loss:</span> <span style="color:var(--accent-red)">${d.loss}</span></div>`;
  if (d.balance)          props += `<div><span style="color:var(--text-muted)">Balance:</span> ${d.balance}</div>`;
  if (d.bank)             props += `<div><span style="color:var(--text-muted)">Bank:</span> ${d.bank}</div>`;
  
  document.getElementById('nd-props').innerHTML = props;

  // Fetch detailed connections
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`${API_URL}/graph/node/${d.id}`, { headers: { 'Authorization': `Bearer ${token}` } });
    const data = await res.json();
    if(data.success) {
      const connections = data.data.connections;
      document.getElementById('nd-connections-count').innerText = connections.length;
      const list = document.getElementById('nd-connections-list');
      list.innerHTML = '';
      connections.forEach(c => {
        const otherId = c.source === d.id ? c.target : c.source;
        const otherNode = graphData.nodes.find(n => n.id === otherId);
        if(otherNode) {
          const li = document.createElement('li');
          li.style.marginBottom = '6px';
          li.innerHTML = `<span style="color:${NODE_COLORS[otherNode.type]}">●</span> ${c.relationType} <strong>${otherNode.label}</strong>`;
          list.appendChild(li);
        }
      });
    }
  } catch(e) {
    console.error(e);
  }
};

function updateGraphStats(data) {
  document.getElementById('gs-nodes').textContent = data.nodes.length;
  document.getElementById('gs-edges').textContent = data.links.length;
  const scammers = data.nodes.filter(n => n.type === 'scammer').length;
  const victims = data.nodes.filter(n => n.type === 'victim').length;
  document.getElementById('gs-rings').textContent = scammers;
  document.getElementById('gs-victims').textContent = victims;
}

window.filterGraph = function(query) {
  if (!nodeElements) return;
  const q = query.toLowerCase();
  nodeElements.style('opacity', d => {
    return !q || d.label.toLowerCase().includes(q) || d.type.includes(q) ? 1 : 0.15;
  });
};

window.updateGraphFilter = function() {
  const checked = new Set([...document.querySelectorAll('.graph-filter:checked')].map(c => c.value));
  if (!nodeElements) return;
  nodeElements.style('opacity', d => checked.has(d.type) ? 1 : 0.1);
  linkElements.style('opacity', d => {
    const sType = typeof d.source === 'object' ? d.source.type : d.source;
    const tType = typeof d.target === 'object' ? d.target.type : d.target;
    const sSource = graphData.nodes.find(n => n.id === sType || n.id === d.source.id);
    const sTarget = graphData.nodes.find(n => n.id === tType || n.id === d.target.id);
    return (sSource && checked.has(sSource.type) && sTarget && checked.has(sTarget.type)) ? 0.6 : 0.05;
  });
};

window.updateRiskThreshold = function(val) {
  document.getElementById('risk-threshold-val').textContent = val;
  window.fetchGraphData(); // Refetch from backend with new limit
};

window.exportGraph = async function(format = 'json') { 
  const token = localStorage.getItem('drishti_token');
  const checkedTypes = [...document.querySelectorAll('.graph-filter:checked')].map(c => c.value);
  const minRisk = document.getElementById('risk-threshold').value;
  let url = `${API_URL}/graph/export/${format}?types=${checkedTypes.join(',')}&riskThreshold=${minRisk}`;

  try {
    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
    if(!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `DRISHTI_Network_Evidence.${format}`;
    a.click();
    showToast(`Graph exported as ${format.toUpperCase()}`, 'success');
  } catch(e) {
    console.error(e);
    showToast('Export failed', 'error');
  }
};

window.filterGraphTimeline = function(val) {
  currentTimelineVal = val;
  if(!graphData || !graphData.links) return;
  
  // val is 0 to 100 percentage
  const edges = graphData.links.slice().sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));
  if(edges.length === 0) return;
  
  const targetIndex = Math.floor((val / 100) * edges.length);
  const visibleEdges = new Set(edges.slice(0, targetIndex).map(e => e.id));
  
  const visibleNodes = new Set();
  edges.slice(0, targetIndex).forEach(e => {
    visibleNodes.add(typeof e.source === 'object' ? e.source.id : e.source);
    visibleNodes.add(typeof e.target === 'object' ? e.target.id : e.target);
  });

  if (linkElements) {
    linkElements.style('display', d => visibleEdges.has(d.id) ? 'block' : 'none');
  }
  if (nodeElements) {
    nodeElements.style('display', d => visibleNodes.has(d.id) || targetIndex === edges.length ? 'block' : 'none');
  }

  if (targetIndex > 0) {
    document.getElementById('graph-timeline-label-val').innerText = new Date(edges[targetIndex-1].timestamp).toLocaleDateString();
  } else {
    document.getElementById('graph-timeline-label-val').innerText = 'Start';
  }
};

window.playGraphTimeline = function() {
  if (timelineInterval) {
    clearInterval(timelineInterval);
    timelineInterval = null;
    document.getElementById('graph-timeline-play').innerHTML = '▶ Play';
    return;
  }
  
  document.getElementById('graph-timeline-play').innerHTML = '⏸ Pause';
  if (currentTimelineVal >= 100) currentTimelineVal = 0;

  timelineInterval = setInterval(() => {
    currentTimelineVal += 2; // +2%
    if (currentTimelineVal > 100) {
      currentTimelineVal = 100;
      clearInterval(timelineInterval);
      timelineInterval = null;
      document.getElementById('graph-timeline-play').innerHTML = '▶ Play';
    }
    document.getElementById('graph-timeline').value = currentTimelineVal;
    filterGraphTimeline(currentTimelineVal);
  }, 100);
};

window.loadNewNetwork = function() {
  window.fetchGraphData();
  showToast('Network data reloaded from MongoDB', 'info');
};
