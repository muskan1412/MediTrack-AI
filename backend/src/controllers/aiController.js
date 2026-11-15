import multer from 'multer';
import prisma from '../prisma.js';
import {
  checkAiStatus,
  askMedicineAssistant,
  getMedicineInformation,
  evaluateDrugInteractions,
  parsePrescriptionFromText,
  extractTextFromPdfBuffer,
} from '../services/aiService.js';

export const getStatus = async (req, res) => {
  try {
    const status = await checkAiStatus();
    return res.status(200).json({ success: true, status });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to inspect AI system status' });
  }
};

export const chatWithAssistant = async (req, res) => {
  try {
    const { prompt, history } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ success: false, message: 'Prompt query is required' });
    }

    const response = await askMedicineAssistant(prompt, history || []);
    return res.status(200).json({
      success: true,
      answer: response.answer,
      source: response.source,
      isDemoMode: response.isDemoMode,
    });
  } catch (err) {
    console.error('AI chat error:', err);
    return res.status(500).json({ success: false, message: 'AI Assistant error: ' + err.message });
  }
};

export const getMedicineInfo = async (req, res) => {
  try {
    const { medicineName } = req.body;
    if (!medicineName || !medicineName.trim()) {
      return res.status(400).json({ success: false, message: 'Medicine name is required for information search' });
    }

    const monograph = await getMedicineInformation(medicineName.trim());
    return res.status(200).json({
      success: true,
      data: monograph,
    });
  } catch (err) {
    console.error('getMedicineInfo error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve medicine information: ' + err.message });
  }
};

export const checkInteractions = async (req, res) => {
  try {
    const { medicines } = req.body; // array of medicine names e.g. ["Warfarin", "Aspirin"]
    if (!medicines || !Array.isArray(medicines) || medicines.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least 2 medicine names to evaluate interactions.',
      });
    }

    const result = await evaluateDrugInteractions(medicines, req.user?.id);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('Check interactions error:', err);
    return res.status(500).json({ success: false, message: 'Failed to evaluate interactions: ' + err.message });
  }
};

export const getInteractionHistory = async (req, res) => {
  try {
    const history = await prisma.drugInteractionHistory.findMany({
      where: { userId: req.user.id },
      orderBy: { checkedAt: 'desc' },
      take: 25,
    });

    const parsedHistory = history.map((h) => {
      let meds = [];
      try {
        meds = JSON.parse(h.medicinesChecked);
      } catch (e) {
        meds = [h.medicinesChecked];
      }
      return {
        ...h,
        medicinesChecked: meds,
      };
    });

    return res.status(200).json({ success: true, history: parsedHistory });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve interaction history' });
  }
};

export const deleteInteractionHistory = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === 'all') {
      await prisma.drugInteractionHistory.deleteMany({
        where: { userId: req.user.id },
      });
      return res.status(200).json({ success: true, message: 'Interaction history cleared' });
    }

    await prisma.drugInteractionHistory.delete({
      where: { id },
    });
    return res.status(200).json({ success: true, message: 'History record deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete history record' });
  }
};

export const parsePrescription = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Raw prescription text is required' });
    }

    const parsed = await parsePrescriptionFromText(text);
    return res.status(200).json({
      success: true,
      parsed,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to parse prescription text' });
  }
};

export const extractPdf = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'PDF document file is required' });
    }

    const extracted = await extractTextFromPdfBuffer(req.file.buffer);
    return res.status(200).json({
      success: true,
      text: extracted.text,
      pagesCount: extracted.pagesCount,
    });
  } catch (err) {
    console.error('PDF extraction error:', err);
    return res.status(500).json({ success: false, message: 'Failed to extract text from PDF: ' + err.message });
  }
};

export const getAllDrugInteractions = async (req, res) => {
  try {
    const interactions = await prisma.drugInteraction.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ success: true, interactions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve interaction registry' });
  }
};
