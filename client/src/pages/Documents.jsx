import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle, Clock, AlertCircle, Trash2, RefreshCw } from 'lucide-react';
import { documentsAPI } from '../services/api';

const categoryColors = {
  sop: 'text-ops-accent2', manual: 'text-ops-accent', inspection: 'text-ops-warning',
  incident: 'text-ops-danger', compliance: 'text-ops-success', maintenance: 'text-ops-accent',
  engineering: 'text-purple-400', other: 'text-ops-muted',
};

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadDocs = async () => {
    try {
      const res = await documentsAPI.list();
      setDocuments(res.data.documents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDocs(); }, []);

  const onDrop = useCallback(async (files) => {
    setUploading(true);
    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name);
      try {
        await documentsAPI.upload(formData);
      } catch (err) {
        console.error('Upload error:', err);
      }
    }
    setUploading(false);
    loadDocs();
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'image/*': ['.png', '.jpg', '.jpeg', '.tiff'],
    },
  });

  const statusIcon = (status) => {
    switch (status) {
      case 'indexed': return <CheckCircle className="w-4 h-4 text-ops-success" />;
      case 'processing': return <Clock className="w-4 h-4 text-ops-warning animate-spin" />;
      case 'failed': return <AlertCircle className="w-4 h-4 text-ops-danger" />;
      default: return <Clock className="w-4 h-4 text-ops-muted" />;
    }
  };

  return (
    <div className="space-y-6">
      <div
        {...getRootProps()}
        className={`glass-card border-2 border-dashed p-10 text-center cursor-pointer transition-all ${
          isDragActive ? 'border-ops-accent bg-ops-accent/5' : 'border-ops-border hover:border-ops-accent/30'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className={`w-10 h-10 mx-auto mb-3 ${isDragActive ? 'text-ops-accent' : 'text-ops-muted'}`} />
        <p className="text-sm font-medium">{isDragActive ? 'Drop files here...' : 'Drag & drop documents or click to upload'}</p>
        <p className="text-xs text-ops-muted mt-1">PDF, DOCX, TXT, XLSX, Images — OCR & semantic indexing enabled</p>
        {uploading && <p className="text-xs text-ops-accent mt-2 animate-pulse">Processing pipeline: Upload → Parse → OCR → Chunk → Embed → Graph</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {documents.map((doc, i) => (
            <motion.div
              key={doc._id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: i * 0.03 }}
              className="glass-card-hover p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className={`w-5 h-5 flex-shrink-0 ${categoryColors[doc.category] || categoryColors.other}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{doc.title}</p>
                    <p className="text-[10px] text-ops-muted mt-0.5 uppercase">{doc.category} • v{doc.version || 1}</p>
                  </div>
                </div>
                {statusIcon(doc.status)}
              </div>

              {doc.classification && (
                <div className="mt-2 text-[10px] text-ops-muted">
                  Classification: {doc.classification.type || doc.category} ({((doc.classification.confidence || 0) * 100).toFixed(0)}%)
                </div>
              )}

              {doc.processingSteps && (
                <div className="mt-3 flex gap-1">
                  {doc.processingSteps.map(step => (
                    <div
                      key={step.step}
                      className={`flex-1 h-1 rounded-full ${
                        step.status === 'completed' ? 'bg-ops-success' :
                        step.status === 'in_progress' ? 'bg-ops-warning animate-pulse' :
                        step.status === 'skipped' ? 'bg-ops-border' : 'bg-ops-border/50'
                      }`}
                      title={`${step.step}: ${step.status}`}
                    />
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-[10px] text-ops-muted">
                <span>{doc.chunkCount || 0} chunks indexed</span>
                <div className="flex gap-2">
                  <button onClick={() => documentsAPI.delete(doc._id).then(loadDocs)} className="hover:text-ops-danger">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
