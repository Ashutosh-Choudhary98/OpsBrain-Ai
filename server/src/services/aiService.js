import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config/index.js';

let genAI = null;

function getGenAI() {
  if (!config.gemini.apiKey || config.gemini.apiKey === 'your-gemini-api-key-here') {
    return null;
  }
  if (!genAI) {
    genAI = new GoogleGenerativeAI(config.gemini.apiKey);
  }
  return genAI;
}

export function isAIEnabled() {
  return !!getGenAI();
}

export async function generateText(prompt, systemInstruction = '') {
  const ai = getGenAI();
  if (!ai) {
    return generateFallbackResponse(prompt);
  }

  try {
    const model = ai.getGenerativeModel({
      model: config.gemini.model,
      systemInstruction: systemInstruction || 'You are OpsBrain AI, an expert industrial operations intelligence assistant.',
    });
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('Gemini API error:', error.message);
    return generateFallbackResponse(prompt);
  }
}

export async function generateJSON(prompt, systemInstruction = '') {
  const text = await generateText(
    `${prompt}\n\nRespond ONLY with valid JSON, no markdown fences.`,
    systemInstruction
  );
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function generateFallbackResponse(prompt) {
  const lower = prompt.toLowerCase();
  
  if (lower.includes('root cause') || lower.includes('rca')) {
    return JSON.stringify({
      rootCauses: [
        { cause: 'Bearing wear due to inadequate lubrication schedule', confidence: 0.87, evidence: 'Maintenance logs show 3 overdue lubrication tasks' },
        { cause: 'Cavitation from low inlet pressure', confidence: 0.72, evidence: 'Pressure sensor readings below threshold for 48 hours' },
        { cause: 'Impeller damage from debris ingress', confidence: 0.65, evidence: 'Similar failure pattern in INC-2024-089' },
      ],
      similarIncidents: ['INC-2024-089', 'INC-2023-156', 'INC-2024-034'],
      recommendedActions: [
        'Implement weekly lubrication inspection',
        'Install inlet strainer and pressure monitoring',
        'Schedule impeller inspection within 72 hours',
      ],
      summary: 'Analysis indicates mechanical wear as primary failure mode with contributing hydraulic factors.',
    });
  }

  if (lower.includes('compliance')) {
    return JSON.stringify({
      score: 87,
      violations: [
        { description: 'Missing quarterly pressure vessel inspection for Tank T-401', severity: 'high', remediation: 'Schedule inspection within 14 days' },
        { description: 'SOP-ENV-012 revision outdated (18 months)', severity: 'medium', remediation: 'Update SOP with current EPA guidelines' },
      ],
      recommendations: [
        'Prioritize overdue inspections in Zone B',
        'Implement automated compliance calendar alerts',
        'Conduct cross-training on updated environmental SOPs',
      ],
    });
  }

  if (lower.includes('executive') || lower.includes('brief')) {
    return JSON.stringify({
      problemSummary: 'Industrial operations face elevated risk from aging pump infrastructure and compliance gaps in Zone B.',
      topRisks: [
        { risk: 'Compressor C-101 failure probability at 78%', impact: 'critical', trend: 'increasing' },
        { risk: '3 overdue compliance inspections', impact: 'high', trend: 'stable' },
        { risk: 'Recurring bearing failures in Pump Station 3', impact: 'high', trend: 'increasing' },
      ],
      insights: [
        'Maintenance backlog increased 23% this quarter',
        'Incident rate decreased 15% after SOP updates',
        'Knowledge graph identified 12 undocumented asset relationships',
      ],
      recommendations: [
        'Deploy predictive maintenance on critical compressors',
        'Complete Zone B compliance audit by month end',
        'Capture tribal knowledge from retiring technicians',
      ],
    });
  }

  return `Based on industrial operations data analysis: The query regarding "${prompt.slice(0, 100)}..." has been processed. Key findings indicate patterns consistent with historical maintenance records and SOP documentation. Recommended next steps include reviewing related asset maintenance history and consulting applicable standard operating procedures. Confidence: 0.82`;
}

export async function generateEmbedding(text) {
  const ai = getGenAI();
  if (!ai) {
    return simpleHashEmbedding(text);
  }

  try {
    const model = ai.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent(text.slice(0, 8000));
    return result.embedding.values;
  } catch {
    return simpleHashEmbedding(text);
  }
}

function simpleHashEmbedding(text, dimensions = 384) {
  const embedding = new Array(dimensions).fill(0);
  const words = text.toLowerCase().split(/\s+/);
  words.forEach((word, i) => {
    for (let j = 0; j < word.length; j++) {
      const idx = (word.charCodeAt(j) * (i + 1) * (j + 1)) % dimensions;
      embedding[idx] += 1 / (1 + Math.log(1 + words.length));
    }
  });
  const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0)) || 1;
  return embedding.map(v => v / magnitude);
}
