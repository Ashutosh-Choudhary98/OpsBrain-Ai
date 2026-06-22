import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/database.js';
import { buildGraphFromEntities } from '../services/graphService.js';
import { indexDocument } from '../services/vectorService.js';
import User from '../models/User.js';
import Asset from '../models/Asset.js';
import Incident from '../models/Incident.js';
import Maintenance from '../models/Maintenance.js';
import Compliance from '../models/Compliance.js';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';

const SOPS = [
  { title: 'SOP-MECH-014: Centrifugal Pump Maintenance Procedure', category: 'sop', text: 'Standard procedure for preventive and corrective maintenance of centrifugal pumps including bearing inspection, seal replacement, impeller clearance checks, and lubrication schedules. Applies to all pumps in Process Areas A, B, and C. Required tools: dial indicator, laser alignment tool, torque wrench set. Safety: Lock-out/Tag-out required before any maintenance activity.' },
  { title: 'SOP-SAFETY-007: Gas Leak Emergency Response', category: 'sop', text: 'Emergency response procedure for detected gas leaks. Immediate actions: evacuate personnel within 100m radius, activate emergency shutdown system, notify control room and emergency response team. Detection methods: fixed gas detectors, portable monitors, olfactory detection. PPE requirements: SCBA units, flame-resistant clothing. Communication protocol: use designated emergency channels only.' },
  { title: 'SOP-ENV-012: Environmental Compliance Monitoring', category: 'compliance', text: 'Environmental monitoring and reporting procedures per EPA regulations. Emission limits: VOC < 50 ppm, particulate matter < 30 mg/m3. Sampling frequency: continuous for critical parameters, weekly for secondary parameters. Record retention: 5 years minimum. Quarterly reporting to regulatory authorities required.' },
  { title: 'SOP-ELEC-003: Motor Alignment and Installation', category: 'sop', text: 'Precision alignment procedures for electric motors coupled to driven equipment. Acceptable tolerances: angular misalignment < 0.05mm/100mm, offset < 0.05mm. Methods: laser alignment preferred, dial indicator acceptable for rough alignment. Post-alignment verification: vibration baseline measurement within 24 hours.' },
  { title: 'SOP-PROC-021: Compressor Startup and Shutdown', category: 'sop', text: 'Safe startup and shutdown procedures for reciprocating and centrifugal compressors. Pre-startup checks: oil level, cooling water flow, suction/discharge valve positions, vibration sensors operational. Startup sequence: 15-minute warm-up at minimum speed before loading. Shutdown: gradual unload over 10 minutes, maintain cooling for 30 minutes post-shutdown.' },
];

const INCIDENTS = [
  { incidentId: 'INC-2024-089', title: 'Pump P-301 Bearing Failure', category: 'equipment_failure', severity: 'high', description: 'Centrifugal pump P-301 experienced catastrophic bearing failure during normal operation. Vibration levels exceeded 15mm/s threshold 48 hours prior. Production line 3 shut down for 6 hours.', assetTag: 'P-301', status: 'resolved', rootCause: 'Inadequate lubrication due to missed PM schedule' },
  { incidentId: 'INC-2024-112', title: 'Gas Leak Near Miss - Compressor C-101', category: 'near_miss', severity: 'critical', description: 'Small gas leak detected near compressor C-101 discharge flange during routine inspection. Leak rate estimated at 0.5 kg/hr. No ignition source in vicinity. Repaired within 4 hours.', assetTag: 'C-101', status: 'closed' },
  { incidentId: 'INC-2024-134', title: 'Motor M-112 Overheating Event', category: 'equipment_failure', severity: 'medium', description: 'Drive motor M-112 thermal protection activated at 95°C. Investigation revealed blocked cooling fan and degraded insulation.', assetTag: 'M-112', status: 'investigating' },
  { incidentId: 'INC-2024-156', title: 'Valve V-205 Seat Leakage', category: 'process', severity: 'low', description: 'Control valve V-205 exhibiting seat leakage above acceptable limits. Process upset minimal. Scheduled for repair during next turnaround.', assetTag: 'V-205', status: 'open' },
  { incidentId: 'INC-2024-178', title: 'Tank T-401 Level Sensor Failure', category: 'equipment_failure', severity: 'medium', description: 'Level transmitter on storage tank T-401 failed causing false high-level alarm. Backup level measurement confirmed safe operating level.', assetTag: 'T-401', status: 'resolved' },
  { incidentId: 'INC-2023-156', title: 'Pump P-205 Cavitation Damage', category: 'equipment_failure', severity: 'high', description: 'Impeller damage from sustained cavitation due to low NPSH available. Similar failure pattern to P-301 incident.', assetTag: 'P-205', status: 'closed', rootCause: 'Insufficient suction head' },
];

const ASSETS = [
  { assetId: 'P-301', name: 'Centrifugal Pump P-301', type: 'pump', location: 'Process Area A', zone: 'Zone A', manufacturer: 'FlowServe', healthScore: 62, riskScore: 68, failureProbability: 0.72, maintenancePriority: 'critical', status: 'maintenance' },
  { assetId: 'C-101', name: 'Reciprocating Compressor C-101', type: 'compressor', location: 'Compression Station', zone: 'Zone C', manufacturer: 'Siemens', healthScore: 45, riskScore: 82, failureProbability: 0.78, maintenancePriority: 'critical', status: 'operational' },
  { assetId: 'V-205', name: 'Control Valve V-205', type: 'valve', location: 'Process Area B', zone: 'Zone B', manufacturer: 'Fisher', healthScore: 91, riskScore: 18, failureProbability: 0.12, maintenancePriority: 'low', status: 'operational' },
  { assetId: 'M-112', name: 'Drive Motor M-112', type: 'motor', location: 'Pump Station 3', zone: 'Zone A', manufacturer: 'ABB', healthScore: 78, riskScore: 35, failureProbability: 0.28, maintenancePriority: 'medium', status: 'operational' },
  { assetId: 'T-401', name: 'Storage Tank T-401', type: 'tank', location: 'Tank Farm', zone: 'Zone B', manufacturer: 'CB&I', healthScore: 85, riskScore: 22, failureProbability: 0.15, maintenancePriority: 'low', status: 'operational' },
  { assetId: 'P-205', name: 'Centrifugal Pump P-205', type: 'pump', location: 'Process Area A', zone: 'Zone A', manufacturer: 'FlowServe', healthScore: 71, riskScore: 45, failureProbability: 0.35, maintenancePriority: 'medium', status: 'operational' },
  { assetId: 'HX-301', name: 'Heat Exchanger HX-301', type: 'heat_exchanger', location: 'Process Area C', zone: 'Zone C', manufacturer: 'Alfa Laval', healthScore: 88, riskScore: 15, failureProbability: 0.08, maintenancePriority: 'low', status: 'operational' },
  { assetId: 'CV-102', name: 'Conveyor CV-102', type: 'conveyor', location: 'Material Handling', zone: 'Zone D', manufacturer: 'Siemens', healthScore: 55, riskScore: 58, failureProbability: 0.55, maintenancePriority: 'high', status: 'operational' },
];

async function seed() {
  await connectDB();
  console.log('🌱 Seeding OpsBrain AI demo data...\n');

  await Promise.all([
    User.deleteMany({}), Asset.deleteMany({}), Incident.deleteMany({}),
    Maintenance.deleteMany({}), Compliance.deleteMany({}), Document.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const password = await bcrypt.hash('demo123', 12);
  const users = await User.insertMany([
    { name: 'Alex Chen', email: 'admin@opsbrain.ai', password, role: 'admin', department: 'IT' },
    { name: 'Sarah Mitchell', email: 'manager@opsbrain.ai', password, role: 'manager', department: 'Operations' },
    { name: 'James Rodriguez', email: 'engineer@opsbrain.ai', password, role: 'engineer', department: 'Maintenance' },
    { name: 'Emily Watson', email: 'auditor@opsbrain.ai', password, role: 'auditor', department: 'Compliance' },
  ]);
  console.log('✅ Users created (password: demo123)');

  const assets = await Asset.insertMany(ASSETS.map(a => ({
    ...a,
    installDate: new Date('2018-06-15'),
    lastMaintenance: new Date('2024-10-01'),
    nextMaintenance: new Date('2025-01-15'),
    relatedSOPs: ['SOP-MECH-014', 'SOP-SAFETY-007'],
  })));
  console.log(`✅ ${assets.length} assets created`);

  const assetMap = Object.fromEntries(assets.map(a => [a.assetId, a._id]));

  const incidents = await Incident.insertMany(INCIDENTS.map(inc => ({
    ...inc,
    assetId: assetMap[inc.assetTag],
    occurredAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
    timeline: [
      { event: 'Incident reported', timestamp: new Date(), actor: 'Operator' },
      { event: 'Initial assessment completed', timestamp: new Date(), actor: 'Shift Supervisor' },
    ],
  })));
  console.log(`✅ ${incidents.length} incidents created`);

  const maintenance = await Maintenance.insertMany([
    { workOrderId: 'WO-4521', title: 'P-301 Bearing Replacement', type: 'corrective', status: 'completed', priority: 'critical', assetId: assetMap['P-301'], assetTag: 'P-301', assignedTo: 'James Rodriguez', scheduledDate: new Date('2024-11-01'), completedDate: new Date('2024-11-02'), findings: 'Replaced both drive and non-drive end bearings. Laser alignment performed.' },
    { workOrderId: 'WO-4892', title: 'M-112 Motor Alignment Check', type: 'preventive', status: 'scheduled', priority: 'medium', assetId: assetMap['M-112'], assetTag: 'M-112', assignedTo: 'James Rodriguez', scheduledDate: new Date('2025-01-20') },
    { workOrderId: 'WO-5012', title: 'C-101 Valve Inspection', type: 'inspection', status: 'overdue', priority: 'high', assetId: assetMap['C-101'], assetTag: 'C-101', assignedTo: 'Sarah Mitchell', scheduledDate: new Date('2024-12-01') },
    { workOrderId: 'WO-5103', title: 'HX-301 Tube Bundle Cleaning', type: 'preventive', status: 'scheduled', priority: 'low', assetId: assetMap['HX-301'], assetTag: 'HX-301', scheduledDate: new Date('2025-02-01') },
    { workOrderId: 'WO-5201', title: 'CV-102 Belt Replacement', type: 'corrective', status: 'in_progress', priority: 'high', assetId: assetMap['CV-102'], assetTag: 'CV-102', assignedTo: 'James Rodriguez' },
    { workOrderId: 'WO-5300', title: 'T-401 Internal Inspection', type: 'inspection', status: 'scheduled', priority: 'medium', assetId: assetMap['T-401'], assetTag: 'T-401', scheduledDate: new Date('2025-03-15') },
  ]);
  console.log(`✅ ${maintenance.length} maintenance records created`);

  const compliance = await Compliance.insertMany([
    { recordId: 'AUD-2024-Q3', title: 'Q3 Environmental Compliance Audit', type: 'audit', status: 'compliant', standard: 'ISO 14001', score: 92, inspectionDate: new Date('2024-09-15'), findings: [] },
    { recordId: 'INS-8834', title: 'Pump Station 3 Quarterly Inspection', type: 'inspection', status: 'partial', standard: 'API 610', score: 78, assetId: assetMap['P-301'], inspectionDate: new Date('2024-10-20'), findings: [{ description: 'Bearing lubrication schedule not followed', severity: 'high', status: 'open', remediation: 'Implement automated lubrication tracking' }] },
    { recordId: 'CERT-2024-OSHA', title: 'OSHA Safety Certification', type: 'certification', status: 'compliant', standard: 'OSHA 1910', score: 95, inspectionDate: new Date('2024-08-01'), expiryDate: new Date('2025-08-01') },
    { recordId: 'AUD-2024-Q4-ENV', title: 'Q4 Environmental Audit - Zone B', type: 'audit', status: 'non_compliant', standard: 'EPA 40 CFR', score: 72, inspectionDate: new Date('2024-11-15'), findings: [{ description: 'Missing quarterly pressure vessel inspection for T-401', severity: 'high', status: 'open', remediation: 'Schedule inspection within 14 days' }, { description: 'SOP-ENV-012 revision outdated', severity: 'medium', status: 'open', remediation: 'Update SOP with current guidelines' }] },
    { recordId: 'INS-9001', title: 'Compressor Station Safety Inspection', type: 'inspection', status: 'compliant', standard: 'API 618', score: 88, assetId: assetMap['C-101'], inspectionDate: new Date('2024-11-01') },
  ]);
  console.log(`✅ ${compliance.length} compliance records created`);

  const documents = [];
  for (const sop of SOPS) {
    const doc = await Document.create({
      title: sop.title,
      category: sop.category,
      extractedText: sop.text,
      status: 'indexed',
      metadata: { keywords: sop.title.split(' '), department: 'Operations', assetTags: ['P-301', 'C-101'] },
      classification: { type: sop.category, confidence: 0.92 },
      chunkCount: 1,
      uploadedBy: users[0]._id,
      processingSteps: [
        { step: 'parse', status: 'completed' }, { step: 'chunk', status: 'completed' },
        { step: 'embed', status: 'completed' }, { step: 'classify', status: 'completed' },
        { step: 'graph', status: 'completed' },
      ],
    });
    documents.push(doc);
    await indexDocument(doc._id.toString(), [sop.text], { title: sop.title, category: sop.category, documentId: doc._id.toString() });
  }
  console.log(`✅ ${documents.length} documents indexed`);

  await Notification.insertMany([
    { userId: users[0]._id, type: 'alert', title: 'Critical Asset Alert', message: 'Compressor C-101 failure probability at 78%', severity: 'critical', link: '/assets' },
    { userId: users[0]._id, type: 'maintenance', title: 'Overdue Work Order', message: 'WO-5012 C-101 Valve Inspection is overdue', severity: 'warning', link: '/maintenance' },
    { userId: users[0]._id, type: 'compliance', title: 'Compliance Gap Detected', message: 'Zone B environmental audit found 2 violations', severity: 'warning', link: '/compliance' },
    { userId: users[0]._id, type: 'insight', title: 'AI Insight', message: 'Recurring bearing failure pattern detected across 3 pumps', severity: 'info', link: '/insights' },
  ]);
  console.log('✅ Notifications created');

  const graphEntities = [
    ...assets.map(a => ({ id: a.assetId.toLowerCase(), type: 'Asset', name: a.name, label: 'Asset', assetType: a.type })),
    ...incidents.map(i => ({ id: i.incidentId.toLowerCase(), type: 'Incident', name: i.title, label: 'Incident', severity: i.severity })),
    ...maintenance.map(m => ({ id: m.workOrderId.toLowerCase(), type: 'Maintenance', name: m.title, label: 'Maintenance' })),
    { id: 'sop-mech-014', type: 'SOP', name: 'SOP-MECH-014 Pump Maintenance', label: 'SOP' },
    { id: 'sop-safety-007', type: 'SOP', name: 'SOP-SAFETY-007 Gas Leak Response', label: 'SOP' },
  ];

  const relationships = [
    { from: 'p-301', to: 'inc-2024-089', type: 'HAD_INCIDENT' },
    { from: 'inc-2024-089', to: 'wo-4521', type: 'TRIGGERED' },
    { from: 'wo-4521', to: 'sop-mech-014', type: 'FOLLOWS' },
    { from: 'c-101', to: 'inc-2024-112', type: 'HAD_INCIDENT' },
    { from: 'inc-2024-112', to: 'sop-safety-007', type: 'GOVERNED_BY' },
    { from: 'm-112', to: 'wo-4892', type: 'MAINTAINED_BY' },
    { from: 'c-101', to: 'wo-5012', type: 'MAINTAINED_BY' },
  ];

  for (const entity of graphEntities) {
    await buildGraphFromEntities([entity]);
  }
  for (const rel of relationships) {
    const { createRelationship } = await import('../services/graphService.js');
    await createRelationship(rel.from, rel.to, rel.type);
  }
  console.log('✅ Knowledge graph populated');

  console.log('\n🎉 Demo data seeding complete!');
  console.log('\nDemo accounts (password: demo123):');
  console.log('  admin@opsbrain.ai    (Admin)');
  console.log('  manager@opsbrain.ai  (Manager)');
  console.log('  engineer@opsbrain.ai (Engineer)');
  console.log('  auditor@opsbrain.ai  (Auditor)\n');

  await mongoose.disconnect();
}

seed().catch(err => { console.error('Seed error:', err); process.exit(1); });
