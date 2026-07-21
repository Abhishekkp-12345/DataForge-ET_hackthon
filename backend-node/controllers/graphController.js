const FraudNode = require('../models/FraudNode');
const FraudEdge = require('../models/FraudEdge');

// Seed the database with 100 nodes and 250+ edges
exports.seedGraph = async (req, res) => {
  try {
    const existingNodes = await FraudNode.countDocuments();
    if (existingNodes > 0) {
      return res.status(200).json({ success: true, message: 'Graph data already exists, skipping seed' });
    }

    const nodes = [];
    const edges = [];
    const communities = ['COMM-1', 'COMM-2', 'COMM-3', 'COMM-4'];

    // Create Scammers
    const scammers = [];
    for(let i=0; i<10; i++) {
      scammers.push({
        nodeId: `S${i}`,
        label: `Scammer Operator ${i}`,
        type: 'scammer',
        riskScore: 90 + Math.floor(Math.random() * 10),
        communityId: communities[i % communities.length],
        properties: { location: 'Jamtara', transactions: '₹' + (Math.random()*10).toFixed(1) + ' Cr' }
      });
    }

    // Create Mules
    const mules = [];
    for(let i=0; i<25; i++) {
      mules.push({
        nodeId: `M${i}`,
        label: `Money Mule ${i}`,
        type: 'mule',
        riskScore: 60 + Math.floor(Math.random() * 20),
        communityId: communities[i % communities.length],
        properties: { location: 'Delhi', transactions: '₹' + (Math.random()*50).toFixed(1) + ' Lakh' }
      });
    }

    // Create Victims
    const victims = [];
    for(let i=0; i<40; i++) {
      victims.push({
        nodeId: `V${i}`,
        label: `Victim #${1000 + i}`,
        type: 'victim',
        riskScore: 0,
        communityId: communities[i % communities.length],
        properties: { location: 'Mumbai', loss: '₹' + (Math.random()*20).toFixed(1) + ' Lakh' }
      });
    }

    // Create Accounts
    const accounts = [];
    for(let i=0; i<15; i++) {
      accounts.push({
        nodeId: `A${i}`,
        label: `Bank Acct xxxx${Math.floor(1000 + Math.random() * 9000)}`,
        type: 'account',
        riskScore: 70 + Math.floor(Math.random() * 20),
        communityId: communities[i % communities.length],
        properties: { bank: 'HDFC', balance: '₹' + (Math.random()*10).toFixed(1) + ' Lakh' }
      });
    }

    // Create Phones
    const phones = [];
    for(let i=0; i<10; i++) {
      phones.push({
        nodeId: `P${i}`,
        label: `+91-98${Math.floor(10000000 + Math.random() * 90000000)}`,
        type: 'phone',
        riskScore: 85 + Math.floor(Math.random() * 15),
        communityId: communities[i % communities.length],
        properties: { spoofed: Math.random() > 0.5, calls: Math.floor(Math.random() * 1000) }
      });
    }

    nodes.push(...scammers, ...mules, ...victims, ...accounts, ...phones);

    // Create Edges (Scammer -> Phone)
    const baseDate = new Date();
    baseDate.setMonth(baseDate.getMonth() - 6);

    scammers.forEach(s => {
      const p = phones[Math.floor(Math.random() * phones.length)];
      edges.push({
        source: s.nodeId,
        target: p.nodeId,
        relationType: 'uses',
        strength: 0.9,
        timestamp: new Date(baseDate.getTime() + Math.random() * 10000000000)
      });
    });

    // Create Edges (Phone -> Victim)
    victims.forEach(v => {
      const p = phones[Math.floor(Math.random() * phones.length)];
      edges.push({
        source: p.nodeId,
        target: v.nodeId,
        relationType: 'called',
        strength: 0.6,
        timestamp: new Date(baseDate.getTime() + Math.random() * 10000000000)
      });
    });

    // Create Edges (Victim -> Account)
    victims.forEach(v => {
      const a = accounts[Math.floor(Math.random() * accounts.length)];
      edges.push({
        source: v.nodeId,
        target: a.nodeId,
        relationType: 'transferred',
        strength: 0.8,
        transactionAmount: Math.floor(Math.random() * 100000),
        timestamp: new Date(baseDate.getTime() + Math.random() * 10000000000)
      });
    });

    // Create Edges (Account -> Mule)
    accounts.forEach(a => {
      for(let i=0; i<3; i++) {
        const m = mules[Math.floor(Math.random() * mules.length)];
        edges.push({
          source: a.nodeId,
          target: m.nodeId,
          relationType: 'withdrawal',
          strength: 0.7,
          transactionAmount: Math.floor(Math.random() * 50000),
          timestamp: new Date(baseDate.getTime() + Math.random() * 10000000000)
        });
      }
    });

    // Create Edges (Mule -> Scammer)
    mules.forEach(m => {
      const s = scammers[Math.floor(Math.random() * scammers.length)];
      edges.push({
        source: m.nodeId,
        target: s.nodeId,
        relationType: 'hawala',
        strength: 0.9,
        transactionAmount: Math.floor(Math.random() * 50000),
        timestamp: new Date(baseDate.getTime() + Math.random() * 10000000000)
      });
    });

    await FraudNode.insertMany(nodes);
    await FraudEdge.insertMany(edges);

    res.status(201).json({ success: true, message: `Seeded ${nodes.length} nodes and ${edges.length} edges.` });
  } catch (error) {
    console.error('Error seeding graph:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getNetwork = async (req, res) => {
  try {
    const { riskThreshold, types, community, startDate, endDate, search, limit = 500 } = req.query;
    
    let nodeQuery = {};
    if (riskThreshold) nodeQuery.riskScore = { $gte: Number(riskThreshold) };
    if (types) nodeQuery.type = { $in: types.split(',') };
    if (community) nodeQuery.communityId = community;
    if (search) {
      nodeQuery.$or = [
        { nodeId: new RegExp(search, 'i') },
        { label: new RegExp(search, 'i') }
      ];
    }

    const nodes = await FraudNode.find(nodeQuery).limit(Number(limit)).lean();
    const nodeIds = nodes.map(n => n.nodeId);

    let edgeQuery = {
      $or: [
        { source: { $in: nodeIds } },
        { target: { $in: nodeIds } }
      ]
    };
    
    if (startDate || endDate) {
      edgeQuery.timestamp = {};
      if (startDate) edgeQuery.timestamp.$gte = new Date(startDate);
      if (endDate) edgeQuery.timestamp.$lte = new Date(endDate);
    }

    const edges = await FraudEdge.find(edgeQuery).lean();

    // Re-fetch any missing nodes that are in the edges but got filtered out, to keep graph intact
    const missingNodeIds = new Set();
    edges.forEach(e => {
      if (!nodeIds.includes(e.source)) missingNodeIds.add(e.source);
      if (!nodeIds.includes(e.target)) missingNodeIds.add(e.target);
    });

    if (missingNodeIds.size > 0) {
      const extraNodes = await FraudNode.find({ nodeId: { $in: Array.from(missingNodeIds) } }).lean();
      nodes.push(...extraNodes);
    }

    res.status(200).json({
      success: true,
      data: {
        nodes: nodes.map(n => ({
          id: n.nodeId,
          label: n.label,
          type: n.type,
          risk: n.riskScore,
          communityId: n.communityId,
          ...n.properties
        })),
        links: edges.map(e => ({
          id: e._id,
          source: e.source,
          target: e.target,
          label: e.relationType,
          strength: e.strength,
          timestamp: e.timestamp
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching graph:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getNode = async (req, res) => {
  try {
    const node = await FraudNode.findOne({ nodeId: req.params.id }).lean();
    if (!node) return res.status(404).json({ success: false, error: 'Node not found' });
    
    const connections = await FraudEdge.find({
      $or: [{ source: node.nodeId }, { target: node.nodeId }]
    }).lean();

    res.status(200).json({ success: true, data: { node, connections } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.exportGraph = async (req, res) => {
  try {
    const format = req.params.format || 'json';
    const { riskThreshold, types } = req.query;

    let nodeQuery = {};
    if (riskThreshold) nodeQuery.riskScore = { $gte: Number(riskThreshold) };
    if (types) nodeQuery.type = { $in: types.split(',') };

    const nodes = await FraudNode.find(nodeQuery).lean();
    const nodeIds = nodes.map(n => n.nodeId);
    const edges = await FraudEdge.find({
      source: { $in: nodeIds }, target: { $in: nodeIds }
    }).lean();

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=fraud_network.json');
      return res.send(JSON.stringify({ nodes, edges }, null, 2));
    } else if (format === 'csv') {
      let csv = 'nodeId,label,type,riskScore\n';
      nodes.forEach(n => {
        csv += `${n.nodeId},${n.label},${n.type},${n.riskScore}\n`;
      });
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=fraud_network_nodes.csv');
      return res.send(csv);
    }
    res.status(400).json({ success: false, error: 'Unsupported format' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
